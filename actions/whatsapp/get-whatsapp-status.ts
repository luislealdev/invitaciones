"use server";

import { revalidatePath } from "next/cache";
import { Role, WhatsAppSessionStatus } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { fetchWahaQr, fetchWahaSession } from "@/lib/waha";

// Estado de la sesión de WhatsApp del usuario, sincronizado con WAHA. Incluye el QR mientras se espera el escaneo.
// La interfaz la consulta periódicamente mientras la sesión no está conectada.
export const getWhatsAppStatus = async () => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado", data: null };
    }

    try {
        const dbSession = await prisma.whatsAppSession.findUnique({
            where: { userId: sessionUserId },
            select: { id: true, sessionName: true, status: true, phoneNumber: true },
        });

        if (!dbSession) {
            return { ok: true, message: "Sin WhatsApp vinculado", data: null };
        }

        const live = await fetchWahaSession(dbSession.sessionName);
        if (!live) {
            return {
                ok: true,
                message: "El servidor de WhatsApp no responde",
                data: { status: dbSession.status, phoneNumber: dbSession.phoneNumber, qrCode: null, isReachable: false },
            };
        }

        if (live.status !== dbSession.status || live.phoneNumber !== dbSession.phoneNumber) {
            await prisma.whatsAppSession.update({
                where: { id: dbSession.id },
                data: { status: live.status, phoneNumber: live.phoneNumber },
            });
            revalidatePath("/whatsapp");
        }

        const qrCode =
            live.status === WhatsAppSessionStatus.SCAN_QR_CODE
                ? await fetchWahaQr(dbSession.sessionName)
                : null;

        return {
            ok: true,
            message: "Estado obtenido",
            data: { status: live.status, phoneNumber: live.phoneNumber, qrCode, isReachable: true },
        };
    } catch (error: unknown) {
        console.error("[GET_WHATSAPP_STATUS_ERROR]:", error);
        return { ok: false, message: "Error al consultar tu WhatsApp", data: null };
    }
};

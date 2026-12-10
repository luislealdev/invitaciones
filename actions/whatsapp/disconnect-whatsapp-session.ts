"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { wahaFetch } from "@/lib/waha";

// Desvincula el WhatsApp del usuario: borra el registro y cierra la sesión en WAHA en segundo plano.
export const disconnectWhatsAppSession = async () => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado" };
    }

    try {
        const dbSession = await prisma.whatsAppSession.findUnique({
            where: { userId: sessionUserId },
            select: { id: true, sessionName: true },
        });

        if (!dbSession) {
            return { ok: false, message: "No tienes un WhatsApp vinculado" };
        }

        await prisma.whatsAppSession.delete({ where: { id: dbSession.id } });

        after(async () => {
            for (const [path, method] of [
                [`/api/sessions/${dbSession.sessionName}/logout`, "POST"],
                [`/api/sessions/${dbSession.sessionName}/stop`, "POST"],
                [`/api/sessions/${dbSession.sessionName}`, "DELETE"],
            ]) {
                await wahaFetch(path, { method }, 5000).catch(() => null);
            }
        });

        revalidatePath("/whatsapp");

        return { ok: true, message: "WhatsApp desvinculado" };
    } catch (error: unknown) {
        console.error("[DISCONNECT_WHATSAPP_SESSION_ERROR]:", error);
        return { ok: false, message: "Error al desvincular tu WhatsApp" };
    }
};

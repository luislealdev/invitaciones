"use server";

import { revalidatePath } from "next/cache";
import { Role, WhatsAppSessionStatus } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { getUserWhatsAppSessionName, wahaFetch } from "@/lib/waha";

// Crea (o reanuda) la sesión del usuario en WAHA para que pueda escanear el QR.
export const startWhatsAppSession = async () => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado" };
    }

    const sessionName = getUserWhatsAppSessionName(sessionUserId);

    try {
        const createResponse = await wahaFetch("/api/sessions", {
            method: "POST",
            body: JSON.stringify({ name: sessionName, start: true }),
        });

        // 422: la sesión ya existe en WAHA; solo se inicia.
        if (createResponse.status === 422) {
            await wahaFetch(`/api/sessions/${sessionName}/start`, { method: "POST" }).catch(() => null);
        } else if (!createResponse.ok) {
            console.error("[START_WHATSAPP_SESSION]: WAHA respondió", createResponse.status, await createResponse.text().catch(() => ""));
            return { ok: false, message: "El servidor de WhatsApp no pudo crear la sesión" };
        }

        await prisma.whatsAppSession.upsert({
            where: { userId: sessionUserId },
            update: { sessionName, status: WhatsAppSessionStatus.STARTING, phoneNumber: null },
            create: { userId: sessionUserId, sessionName, status: WhatsAppSessionStatus.STARTING },
        });

        revalidatePath("/whatsapp");

        return { ok: true, message: "Generando el código QR…" };
    } catch (error: unknown) {
        console.error("[START_WHATSAPP_SESSION_ERROR]:", error);
        return { ok: false, message: "No se pudo conectar con el servidor de WhatsApp" };
    }
};

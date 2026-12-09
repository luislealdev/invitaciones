"use server";

import { Role } from "@prisma/client";

import { auth } from "@/auth.config";
import { resolveWorkingSession } from "@/lib/waha";
import { whatsappTestSchema } from "@/schema/whatsapp.schema";
import { sendWhatsApp } from "@/utils/send-whatsapp";

// Manda un mensaje de prueba desde el WhatsApp vinculado del usuario.
export const sendWhatsAppTest = async (data: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado" };
    }

    const parsedData = whatsappTestSchema.safeParse(data);
    if (!parsedData.success) {
        return { ok: false, message: parsedData.error.issues[0]?.message || "Teléfono inválido" };
    }

    try {
        const sessionName = await resolveWorkingSession(sessionUserId);
        if (!sessionName) {
            return { ok: false, message: "Tu WhatsApp no está conectado" };
        }

        const result = await sendWhatsApp(
            parsedData.data.phone,
            "✅ *Mensaje de prueba — Invitta.link*\n\nTu WhatsApp está vinculado. Desde este número se enviarán tus invitaciones.",
            sessionName
        );

        return result.ok
            ? { ok: true, message: "Mensaje de prueba enviado" }
            : { ok: false, message: result.message || "No se pudo enviar el mensaje de prueba" };
    } catch (error: unknown) {
        console.error("[SEND_WHATSAPP_TEST_ERROR]:", error);
        return { ok: false, message: "Error al enviar el mensaje de prueba" };
    }
};

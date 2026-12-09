"use server";

import { revalidatePath } from "next/cache";
import { InvitationStatus, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { invitationMessagesSchema } from "@/schema/invitation.schema";

// Guarda los textos de WhatsApp y correo con los que se envía la invitación.
export const updateInvitationMessages = async (data: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAdmin = session?.user?.role === Role.ADMIN;
    const isAllowedRole = isAdmin || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado" };
    }

    const parsedData = invitationMessagesSchema.safeParse(data);
    if (!parsedData.success) {
        return { ok: false, message: parsedData.error.issues[0]?.message || "Mensajes inválidos" };
    }

    try {
        const { invitationId, ...messages } = parsedData.data;

        const invitation = await prisma.invitation.findUnique({
            where: { id: invitationId },
            select: { userId: true, status: true },
        });

        if (!invitation || invitation.status === InvitationStatus.ARCHIVED) {
            return { ok: false, message: "La invitación no existe o está archivada" };
        }
        if (!isAdmin && invitation.userId !== sessionUserId) {
            return { ok: false, message: "No tienes permisos sobre esta invitación" };
        }

        await prisma.invitation.update({ where: { id: invitationId }, data: messages });

        revalidatePath(`/invitations/${invitationId}/guests`);

        return { ok: true, message: "Mensajes guardados" };
    } catch (error: unknown) {
        console.error("[UPDATE_INVITATION_MESSAGES_ERROR]:", error);
        return { ok: false, message: "Error al guardar los mensajes" };
    }
};

"use server";

import { revalidatePath } from "next/cache";
import { InvitationStatus, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { positiveIdSchema } from "@/schema/json.schema";

export async function getUnassignedMessagesCount() {
    const session = await auth();
    if (!session?.user || session.user.role !== Role.ADMIN) {
        return {
            ok: false,
            count: 0,
        };
    }

    try {
        const count = await prisma.message.count({
            where: {
                invitationId: null,
                isActive: true,
            },
        });

        return {
            ok: true,
            count,
        };
    } catch (error: unknown) {
        console.error("[GET_UNASSIGNED_MESSAGES_COUNT_ERROR]:", error);
        return {
            ok: false,
            count: 0,
        };
    }
}

export async function assignUnassignedMessagesToInvitation(invitationId: unknown) {
    const session = await auth();
    if (!session?.user || session.user.role !== Role.ADMIN) {
        return {
            ok: false,
            count: 0,
            message: "Solo un administrador puede vincular mensajes previos",
        };
    }

    const parsedId = positiveIdSchema.safeParse(invitationId);
    if (!parsedId.success) {
        return {
            ok: false,
            count: 0,
            message: parsedId.error.issues[0]?.message || "Identificador de invitación inválido",
        };
    }

    try {
        const invitation = await prisma.invitation.findUnique({
            where: { id: parsedId.data },
            select: { id: true, status: true },
        });

        if (!invitation || invitation.status === InvitationStatus.ARCHIVED) {
            return {
                ok: false,
                count: 0,
                message: "La invitación especificada no existe o está archivada",
            };
        }

        const result = await prisma.message.updateMany({
            where: {
                invitationId: null,
                isActive: true,
            },
            data: {
                invitationId: parsedId.data,
            },
        });

        revalidatePath("/messages");
        revalidatePath("/invitations");
        revalidatePath(`/invitations/${parsedId.data}/messages`);

        return {
            ok: true,
            count: result.count,
            message:
                result.count > 0
                    ? `Se vincularon ${result.count} mensajes a esta invitación`
                    : "No había mensajes pendientes por vincular",
        };
    } catch (error: unknown) {
        console.error("[ASSIGN_UNASSIGNED_MESSAGES_ERROR]:", error);
        return {
            ok: false,
            count: 0,
            message: "No se pudieron vincular los mensajes previos",
        };
    }
}

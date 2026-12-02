"use server";

import { revalidatePath } from "next/cache";
import { InvitationStatus, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { positiveIdSchema } from "@/schema/json.schema";

export const deleteInvitation = async (id: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return {
            ok: false,
            message: "No tienes permisos para eliminar invitaciones",
        };
    }

    const parsedId = positiveIdSchema.safeParse(id);
    if (!parsedId.success) {
        return {
            ok: false,
            message: parsedId.error.issues[0]?.message || "Identificador de invitación inválido",
        };
    }

    try {
        const isAdmin = session.user.role === Role.ADMIN;

        const existing = await prisma.invitation.findUnique({
            where: { id: parsedId.data },
            select: { id: true, userId: true, status: true },
        });

        if (!existing) {
            return {
                ok: false,
                message: "La invitación especificada no existe",
            };
        }

        if (!isAdmin && existing.userId !== sessionUserId) {
            return {
                ok: false,
                message: "No tienes permisos para eliminar esta invitación",
            };
        }

        if (existing.status === InvitationStatus.ARCHIVED) {
            return {
                ok: false,
                message: "La invitación ya se encuentra archivada",
            };
        }

        await prisma.invitation.update({
            where: { id: parsedId.data },
            data: { status: InvitationStatus.ARCHIVED },
        });

        revalidatePath("/");
        revalidatePath("/invitations");
        revalidatePath("/messages");

        return {
            ok: true,
            message: "Invitación archivada exitosamente",
        };
    } catch (error: unknown) {
        console.error("[DELETE_INVITATION_ERROR]:", error);
        return {
            ok: false,
            message: "Error al archivar la invitación",
        };
    }
};

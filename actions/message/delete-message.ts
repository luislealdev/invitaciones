"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { positiveIdSchema } from "@/schema/json.schema";

export async function deleteMessage(id: unknown) {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAdmin = session?.user?.role === Role.ADMIN;

    if (!session?.user || (!isAdmin && (!Number.isInteger(sessionUserId) || sessionUserId <= 0))) {
        return {
            ok: false,
            message: "No tienes permisos para eliminar mensajes",
        };
    }

    const parsedId = positiveIdSchema.safeParse(id);
    if (!parsedId.success) {
        return {
            ok: false,
            message: parsedId.error.issues[0]?.message || "Identificador de mensaje inválido",
        };
    }

    try {
        const existing = await prisma.message.findUnique({
            where: { id: parsedId.data },
            include: {
                invitation: {
                    select: { userId: true },
                },
            },
        });

        if (!existing) {
            return {
                ok: false,
                message: "El mensaje especificado no existe",
            };
        }

        if (!existing.isActive) {
            return {
                ok: false,
                message: "El mensaje ya fue eliminado",
            };
        }

        const isOwner =
            existing.invitation !== null && existing.invitation.userId === sessionUserId;
        if (!isAdmin && !isOwner) {
            return {
                ok: false,
                message: "No tienes permisos para eliminar este mensaje",
            };
        }

        await prisma.message.update({
            where: { id: parsedId.data },
            data: { isActive: false },
        });

        revalidatePath("/messages");
        revalidatePath("/invitations");
        if (existing.invitationId) {
            revalidatePath(`/invitations/${existing.invitationId}/messages`);
        }

        return {
            ok: true,
            message: "Mensaje eliminado exitosamente",
        };
    } catch (error: unknown) {
        console.error("[DELETE_MESSAGE_ERROR]:", error);
        return {
            ok: false,
            message: "No se pudo eliminar el mensaje",
        };
    }
}

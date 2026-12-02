"use server";

import { InvitationStatus, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { positiveIdSchema } from "@/schema/json.schema";

export const getInvitationById = async (id: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return {
            ok: false,
            message: "No autorizado",
            data: null,
        };
    }

    const parsedId = positiveIdSchema.safeParse(id);
    if (!parsedId.success) {
        return {
            ok: false,
            message: parsedId.error.issues[0]?.message || "Identificador de invitación inválido",
            data: null,
        };
    }

    try {
        const isAdmin = session.user.role === Role.ADMIN;

        const invitation = await prisma.invitation.findUnique({
            where: { id: parsedId.data },
            include: {
                template: true,
                blocks: {
                    orderBy: { position: "asc" },
                },
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        role: true,
                    },
                },
                _count: {
                    select: {
                        messages: {
                            where: { isActive: true },
                        },
                        attendances: true,
                    },
                },
            },
        });

        if (!invitation || invitation.status === InvitationStatus.ARCHIVED) {
            return {
                ok: false,
                message: "La invitación no existe o fue archivada",
                data: null,
            };
        }

        if (!isAdmin && invitation.userId !== sessionUserId) {
            return {
                ok: false,
                message: "No tienes permisos para acceder a esta invitación",
                data: null,
            };
        }

        return {
            ok: true,
            message: "Invitación obtenida exitosamente",
            data: invitation,
        };
    } catch (error: unknown) {
        console.error("[GET_INVITATION_BY_ID_ERROR]:", error);
        return {
            ok: false,
            message: "Error al obtener la invitación",
            data: null,
        };
    }
};

"use server";

import { InvitationStatus } from "@prisma/client";

import prisma from "@/lib/prisma";
import { invitationSlugSchema } from "@/schema/invitation.schema";

// Lectura pública (sin sesión): solo invitaciones publicadas y solo los campos que necesita el render.
export const getPublicInvitationBySlug = async (slug: unknown) => {
    const parsedSlug = invitationSlugSchema.safeParse(slug);
    if (!parsedSlug.success) {
        return {
            ok: false,
            message: parsedSlug.error.issues[0]?.message || "El enlace de la invitación no es válido",
            data: null,
        };
    }

    try {
        const invitation = await prisma.invitation.findFirst({
            where: {
                slug: parsedSlug.data,
                status: InvitationStatus.PUBLISHED,
            },
            select: {
                id: true,
                name: true,
                slug: true,
                eventType: true,
                eventDate: true,
                timezone: true,
                soundtrack: true,
                theme: true,
                blocks: {
                    where: { isVisible: true },
                    orderBy: { position: "asc" },
                    select: {
                        id: true,
                        type: true,
                        variant: true,
                        position: true,
                        content: true,
                        styles: true,
                        isVisible: true,
                    },
                },
            },
        });

        if (!invitation) {
            return {
                ok: false,
                message: "La invitación no existe o no está publicada",
                data: null,
            };
        }

        return {
            ok: true,
            message: "Invitación obtenida exitosamente",
            data: invitation,
        };
    } catch (error: unknown) {
        console.error("[GET_PUBLIC_INVITATION_BY_SLUG_ERROR]:", error);
        return {
            ok: false,
            message: "Error al obtener la invitación",
            data: null,
        };
    }
};

"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { positiveIdSchema } from "@/schema/json.schema";

// Quita a un invitado de la invitación. El usuario GUEST se conserva (puede estar en otras invitaciones)
// y sus mensajes quedan sin asistencia ligada (ON DELETE SET NULL).
export const deleteAttendance = async (id: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAdmin = session?.user?.role === Role.ADMIN;
    const isAllowedRole = isAdmin || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return {
            ok: false,
            message: "No tienes permisos para gestionar invitados",
        };
    }

    const parsedId = positiveIdSchema.safeParse(id);
    if (!parsedId.success) {
        return {
            ok: false,
            message: parsedId.error.issues[0]?.message || "Identificador inválido",
        };
    }

    try {
        const attendance = await prisma.attendance.findUnique({
            where: { id: parsedId.data },
            select: { invitationId: true, invitation: { select: { userId: true } } },
        });

        if (!attendance) {
            return {
                ok: false,
                message: "El invitado no existe en esta invitación",
            };
        }

        if (!isAdmin && attendance.invitation.userId !== sessionUserId) {
            return {
                ok: false,
                message: "No tienes permisos para quitar a este invitado",
            };
        }

        await prisma.attendance.delete({ where: { id: parsedId.data } });

        revalidatePath(`/invitations/${attendance.invitationId}/guests`);
        revalidatePath("/invitations");

        return {
            ok: true,
            message: "Invitado eliminado de la lista",
        };
    } catch (error: unknown) {
        console.error("[DELETE_ATTENDANCE_ERROR]:", error);
        return {
            ok: false,
            message: "Error al eliminar al invitado",
        };
    }
};

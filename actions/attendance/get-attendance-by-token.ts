"use server";

import prisma from "@/lib/prisma";
import { attendanceTokenSchema } from "@/schema/attendance.schema";

// Lectura pública: el token del enlace personal identifica al invitado (sin sesión).
export const getAttendanceByToken = async (token: unknown) => {
    const parsedToken = attendanceTokenSchema.safeParse(token);
    if (!parsedToken.success) {
        return { ok: false, message: "El enlace de invitación no es válido", data: null };
    }

    try {
        const attendance = await prisma.attendance.findUnique({
            where: { token: parsedToken.data },
            select: {
                token: true,
                invitationId: true,
                status: true,
                maxAttendees: true,
                attendeeCount: true,
                attendanceDeadline: true,
                guest: { select: { name: true } },
            },
        });

        if (!attendance) {
            return { ok: false, message: "No encontramos tu invitación personal", data: null };
        }

        return { ok: true, message: "Invitado encontrado", data: attendance };
    } catch (error: unknown) {
        console.error("[GET_ATTENDANCE_BY_TOKEN_ERROR]:", error);
        return { ok: false, message: "Error al obtener tu invitación", data: null };
    }
};

"use server";

import { revalidatePath } from "next/cache";
import { AttendanceStatus, InvitationStatus } from "@prisma/client";

import prisma from "@/lib/prisma";
import { rsvpSchema } from "@/schema/attendance.schema";

// Mutación pública: el invitado confirma o declina desde su enlace personal (el token es su credencial).
export const respondAttendance = async (data: unknown) => {
    const parsedData = rsvpSchema.safeParse(data);
    if (!parsedData.success) {
        return { ok: false, message: parsedData.error.issues[0]?.message || "Respuesta inválida" };
    }

    try {
        const { token, status, attendeeCount } = parsedData.data;

        const attendance = await prisma.attendance.findUnique({
            where: { token },
            select: {
                id: true,
                maxAttendees: true,
                attendanceDeadline: true,
                invitation: { select: { id: true, slug: true, status: true } },
            },
        });

        if (!attendance || attendance.invitation.status !== InvitationStatus.PUBLISHED) {
            return { ok: false, message: "Esta invitación ya no está disponible" };
        }

        if (attendance.attendanceDeadline && attendance.attendanceDeadline < new Date()) {
            return { ok: false, message: "La fecha límite para confirmar ya pasó" };
        }

        const isConfirmed = status === AttendanceStatus.CONFIRMED;
        if (isConfirmed && attendeeCount > attendance.maxAttendees) {
            return {
                ok: false,
                message: `Tu invitación es para máximo ${attendance.maxAttendees} ${attendance.maxAttendees === 1 ? "persona" : "personas"}`,
            };
        }

        await prisma.attendance.update({
            where: { id: attendance.id },
            data: {
                status,
                attendeeCount: isConfirmed ? attendeeCount : 0,
                respondedAt: new Date(),
            },
        });

        revalidatePath(`/${attendance.invitation.slug}`);
        revalidatePath(`/invitations/${attendance.invitation.id}/guests`);
        revalidatePath("/invitations");

        return {
            ok: true,
            message: isConfirmed ? "¡Gracias por confirmar! Te esperamos 🎉" : "Gracias por avisarnos 💌",
        };
    } catch (error: unknown) {
        console.error("[RESPOND_ATTENDANCE_ERROR]:", error);
        return { ok: false, message: "No se pudo guardar tu respuesta, intenta de nuevo" };
    }
};

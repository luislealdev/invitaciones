"use server";

import { DeliveryChannel, DeliveryStatus, InvitationStatus, Prisma, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { sendingTargetsSchema } from "@/schema/invitation.schema";

// Invitados a los que se puede enviar por el canal elegido (tienen teléfono o correo).
// Con onlyUnsent se omiten los que ya recibieron la invitación por ese canal.
export const getSendingTargets = async (data: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAdmin = session?.user?.role === Role.ADMIN;
    const isAllowedRole = isAdmin || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado", data: null };
    }

    const parsedData = sendingTargetsSchema.safeParse(data);
    if (!parsedData.success) {
        return { ok: false, message: parsedData.error.issues[0]?.message || "Datos inválidos", data: null };
    }

    try {
        const { invitationId, channel, onlyUnsent } = parsedData.data;

        const invitation = await prisma.invitation.findUnique({
            where: { id: invitationId },
            select: { userId: true, status: true },
        });

        if (!invitation || invitation.status === InvitationStatus.ARCHIVED) {
            return { ok: false, message: "La invitación no existe o está archivada", data: null };
        }
        if (!isAdmin && invitation.userId !== sessionUserId) {
            return { ok: false, message: "No tienes permisos sobre esta invitación", data: null };
        }

        const hasContact: Prisma.UserWhereInput =
            channel === DeliveryChannel.WHATSAPP
                ? { phone: { not: null } }
                : { email: { not: null } };

        const [targets, total] = await Promise.all([
            prisma.attendance.findMany({
                where: {
                    invitationId,
                    guest: hasContact,
                    ...(onlyUnsent && {
                        deliveries: { none: { channel, status: DeliveryStatus.SENT } },
                    }),
                },
                orderBy: { id: "asc" },
                select: { id: true },
            }),
            prisma.attendance.count({ where: { invitationId } }),
        ]);

        return {
            ok: true,
            message: "Destinatarios obtenidos",
            data: { attendanceIds: targets.map((target) => target.id), total },
        };
    } catch (error: unknown) {
        console.error("[GET_SENDING_TARGETS_ERROR]:", error);
        return { ok: false, message: "Error al preparar el envío", data: null };
    }
};

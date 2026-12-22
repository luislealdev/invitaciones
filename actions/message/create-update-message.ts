"use server";

import { revalidatePath } from "next/cache";
import { InvitationStatus, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { messageSchema } from "@/schema/message.schema";

export async function createUpdateMessage(data: unknown) {
    const parsedData = messageSchema.safeParse(data);

    if (!parsedData.success) {
        return {
            ok: false,
            message: parsedData.error.issues[0]?.message || "Información inválida",
        };
    }

    try {
        const {
            id,
            name,
            content,
            invitationId,
            guestId,
            attendanceId,
            isActive,
        } = parsedData.data;

        const cleanName = name.trim();
        const cleanContent = content.trim();

        // Caso 1: Edición de mensaje existente (requiere sesión y propiedad o rol ADMIN)
        if (id) {
            const session = await auth();
            const sessionUserId = Number(session?.user?.id);
            const isAdmin = session?.user?.role === Role.ADMIN;

            if (!session?.user || (!isAdmin && (!Number.isInteger(sessionUserId) || sessionUserId <= 0))) {
                return {
                    ok: false,
                    message: "No tienes permisos para editar mensajes",
                };
            }

            const existing = await prisma.message.findUnique({
                where: { id },
                include: {
                    invitation: {
                        select: { userId: true },
                    },
                },
            });

            if (!existing || !existing.isActive) {
                return {
                    ok: false,
                    message: "El mensaje especificado no existe",
                };
            }

            const isOwner =
                existing.invitation !== null && existing.invitation.userId === sessionUserId;
            if (!isAdmin && !isOwner) {
                return {
                    ok: false,
                    message: "No tienes permisos para editar este mensaje",
                };
            }

            if (invitationId !== undefined && invitationId !== null && invitationId !== existing.invitationId) {
                const targetInvitation = await prisma.invitation.findUnique({
                    where: { id: invitationId },
                    select: { id: true, userId: true, status: true },
                });

                if (!targetInvitation || targetInvitation.status === InvitationStatus.ARCHIVED) {
                    return {
                        ok: false,
                        message: "La invitación especificada no existe o está archivada",
                    };
                }

                if (!isAdmin && targetInvitation.userId !== sessionUserId) {
                    return {
                        ok: false,
                        message: "No tienes permisos para asociar el mensaje a esta invitación",
                    };
                }
            }

            if (guestId !== undefined && guestId !== null && guestId !== existing.guestId) {
                const targetGuest = await prisma.user.findUnique({
                    where: { id: guestId },
                    select: { id: true },
                });

                if (!targetGuest) {
                    return {
                        ok: false,
                        message: "El invitado especificado no existe",
                    };
                }
            }

            if (attendanceId !== undefined && attendanceId !== null && attendanceId !== existing.attendanceId) {
                const targetAttendance = await prisma.attendance.findUnique({
                    where: { id: attendanceId },
                    select: { id: true, invitationId: true },
                });

                const targetInvitationId = invitationId ?? existing.invitationId;
                if (!targetAttendance || targetAttendance.invitationId !== targetInvitationId) {
                    return {
                        ok: false,
                        message: "El registro de asistencia no pertenece a esta invitación",
                    };
                }
            }

            const updatedMessage = await prisma.message.update({
                where: { id },
                data: {
                    name: cleanName,
                    content: cleanContent,
                    ...(invitationId !== undefined ? { invitationId } : {}),
                    ...(guestId !== undefined ? { guestId } : {}),
                    ...(attendanceId !== undefined ? { attendanceId } : {}),
                    ...(isAdmin && isActive !== undefined ? { isActive } : {}),
                },
            });

            revalidatePath("/messages");
            revalidatePath("/invitations");
            if (updatedMessage.invitationId) {
                revalidatePath(`/invitations/${updatedMessage.invitationId}/messages`);
            }
            if (existing.invitationId && existing.invitationId !== updatedMessage.invitationId) {
                revalidatePath(`/invitations/${existing.invitationId}/messages`);
            }

            return {
                ok: true,
                message: "Mensaje actualizado exitosamente",
                data: updatedMessage,
            };
        }

        // Caso 2: Creación de mensaje (pública solo en invitaciones PUBLISHED, o manual del dueño/ADMIN)
        const targetInvitation = await prisma.invitation.findUnique({
            where: { id: invitationId },
            select: { id: true, userId: true, status: true },
        });

        if (!targetInvitation || targetInvitation.status === InvitationStatus.ARCHIVED) {
            return {
                ok: false,
                message: "La invitación especificada no existe o está archivada",
            };
        }

        if (targetInvitation.status !== InvitationStatus.PUBLISHED) {
            const session = await auth();
            const sessionUserId = Number(session?.user?.id);
            const isAdmin = session?.user?.role === Role.ADMIN;
            const isOwner =
                Boolean(session?.user) &&
                Number.isInteger(sessionUserId) &&
                sessionUserId === targetInvitation.userId;

            if (!isAdmin && !isOwner) {
                return {
                    ok: false,
                    message: "Esta invitación no está disponible para recibir mensajes",
                };
            }
        }

        if (guestId !== undefined && guestId !== null) {
            const targetGuest = await prisma.user.findUnique({
                where: { id: guestId },
                select: { id: true },
            });

            if (!targetGuest) {
                return {
                    ok: false,
                    message: "El invitado especificado no existe",
                };
            }
        }

        if (attendanceId !== undefined && attendanceId !== null) {
            const targetAttendance = await prisma.attendance.findUnique({
                where: { id: attendanceId },
                select: { id: true, invitationId: true },
            });

            if (!targetAttendance || targetAttendance.invitationId !== invitationId) {
                return {
                    ok: false,
                    message: "El registro de asistencia no pertenece a esta invitación",
                };
            }
        }

        const newMessage = await prisma.message.create({
            data: {
                name: cleanName,
                content: cleanContent,
                invitationId,
                guestId: guestId ?? null,
                attendanceId: attendanceId ?? null,
                isActive: true,
            },
        });

        revalidatePath("/messages");
        revalidatePath("/invitations");
        if (newMessage.invitationId) {
            revalidatePath(`/invitations/${newMessage.invitationId}/messages`);
        }

        return {
            ok: true,
            message: "Mensaje enviado exitosamente",
            data: newMessage,
        };
    } catch (error: unknown) {
        console.error("[CREATE_UPDATE_MESSAGE_ERROR]:", error);
        return {
            ok: false,
            message: "Error al enviar el mensaje",
        };
    }
}

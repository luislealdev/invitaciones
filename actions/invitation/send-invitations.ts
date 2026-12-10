"use server";

import { revalidatePath } from "next/cache";
import { DeliveryChannel, DeliveryStatus, InvitationStatus, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { resolveWorkingSession } from "@/lib/waha";
import {
    DEFAULT_EMAIL_MESSAGE,
    DEFAULT_EMAIL_SUBJECT,
    DEFAULT_WHATSAPP_MESSAGE,
    renderInvitationMessage,
} from "@/lib/templates/invitation-messages";
import { sendInvitationsSchema } from "@/schema/invitation.schema";
import { formatEventDateTime } from "@/utils/format-date";
import { sendInvitationEmail } from "@/utils/sendEmail";
import { sendWhatsApp } from "@/utils/send-whatsapp";
import { buildGuestInvitationLink } from "@/utils/utils";

// Pausa aleatoria entre mensajes de WhatsApp para no parecer envío masivo (reduce el riesgo de bloqueo).
const waitBetweenMessages = () =>
    new Promise((resolve) => setTimeout(resolve, 1500 + Math.random() * 2000));

// Envía la invitación a un lote de invitados (máx. 10) y registra el resultado de cada envío.
export const sendInvitations = async (data: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAdmin = session?.user?.role === Role.ADMIN;
    const isAllowedRole = isAdmin || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado", data: null };
    }

    const parsedData = sendInvitationsSchema.safeParse(data);
    if (!parsedData.success) {
        return { ok: false, message: parsedData.error.issues[0]?.message || "Datos inválidos", data: null };
    }

    try {
        const { invitationId, channel, attendanceIds } = parsedData.data;

        const invitation = await prisma.invitation.findUnique({
            where: { id: invitationId },
            select: {
                userId: true,
                status: true,
                name: true,
                slug: true,
                eventDate: true,
                timezone: true,
                whatsappMessage: true,
                emailSubject: true,
                emailMessage: true,
            },
        });

        if (!invitation || invitation.status === InvitationStatus.ARCHIVED) {
            return { ok: false, message: "La invitación no existe o está archivada", data: null };
        }
        if (!isAdmin && invitation.userId !== sessionUserId) {
            return { ok: false, message: "No tienes permisos sobre esta invitación", data: null };
        }
        if (invitation.status !== InvitationStatus.PUBLISHED) {
            return { ok: false, message: "Publica tu invitación antes de enviarla", data: null };
        }

        // Los mensajes salen del WhatsApp del dueño de la invitación.
        const whatsappSession =
            channel === DeliveryChannel.WHATSAPP ? await resolveWorkingSession(invitation.userId) : null;
        if (channel === DeliveryChannel.WHATSAPP && !whatsappSession) {
            return { ok: false, message: "Vincula tu WhatsApp antes de enviar", data: null };
        }

        const attendances = await prisma.attendance.findMany({
            where: { id: { in: attendanceIds }, invitationId },
            select: { id: true, token: true, guest: { select: { name: true, phone: true, email: true } } },
        });

        const fecha =
            formatEventDateTime(invitation.eventDate, invitation.timezone) || "la fecha indicada en la invitación";

        const deliveries: { attendanceId: number; channel: DeliveryChannel; status: DeliveryStatus; error: string | null }[] = [];

        for (const attendance of attendances) {
            const values = {
                nombre: attendance.guest.name,
                evento: invitation.name,
                fecha,
                link: buildGuestInvitationLink(invitation.slug, attendance.token),
            };

            let error: string | null = null;
            if (channel === DeliveryChannel.WHATSAPP) {
                if (!attendance.guest.phone || !whatsappSession) {
                    error = "El invitado no tiene teléfono";
                } else {
                    await waitBetweenMessages();
                    const result = await sendWhatsApp(
                        attendance.guest.phone,
                        renderInvitationMessage(invitation.whatsappMessage || DEFAULT_WHATSAPP_MESSAGE, values),
                        whatsappSession
                    );
                    error = result.ok ? null : result.message || "WhatsApp no aceptó el mensaje";
                }
            } else if (!attendance.guest.email) {
                error = "El invitado no tiene correo";
            } else {
                const result = await sendInvitationEmail({
                    to: attendance.guest.email,
                    subject: renderInvitationMessage(invitation.emailSubject || DEFAULT_EMAIL_SUBJECT, values),
                    eventName: invitation.name,
                    message: renderInvitationMessage(invitation.emailMessage || DEFAULT_EMAIL_MESSAGE, values),
                    link: values.link,
                });
                error = result.ok ? null : result.error || "No se pudo enviar el correo";
            }

            deliveries.push({
                attendanceId: attendance.id,
                channel,
                status: error ? DeliveryStatus.FAILED : DeliveryStatus.SENT,
                error,
            });
        }

        await prisma.invitationDelivery.createMany({ data: deliveries });

        revalidatePath(`/invitations/${invitationId}/guests`);

        const sent = deliveries.filter((delivery) => delivery.status === DeliveryStatus.SENT).length;
        return {
            ok: true,
            message: `${sent} enviada${sent === 1 ? "" : "s"}, ${deliveries.length - sent} con error`,
            data: { sent, failed: deliveries.length - sent },
        };
    } catch (error: unknown) {
        console.error("[SEND_INVITATIONS_ERROR]:", error);
        return { ok: false, message: "Error al enviar las invitaciones", data: null };
    }
};

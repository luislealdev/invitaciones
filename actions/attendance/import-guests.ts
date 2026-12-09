"use server";

import { revalidatePath } from "next/cache";
import { InvitationStatus, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { importGuestsSchema } from "@/schema/attendance.schema";
import { cleanPhoneNumber } from "@/utils/whatsapp";

// Agrega invitados a una invitación (uno a uno, desde Excel o desde una lista pegada).
// Reutiliza el usuario si ya existe con ese correo o teléfono; si no, lo crea como GUEST.
export const importGuests = async (data: unknown) => {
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

    const parsedData = importGuestsSchema.safeParse(data);
    if (!parsedData.success) {
        return {
            ok: false,
            message: parsedData.error.issues[0]?.message || "La lista de invitados no es válida",
        };
    }

    try {
        const { invitationId, guests } = parsedData.data;

        const invitation = await prisma.invitation.findUnique({
            where: { id: invitationId },
            select: { userId: true, status: true },
        });

        if (!invitation || invitation.status === InvitationStatus.ARCHIVED) {
            return {
                ok: false,
                message: "La invitación no existe o está archivada",
            };
        }

        if (!isAdmin && invitation.userId !== sessionUserId) {
            return {
                ok: false,
                message: "No tienes permisos para gestionar los invitados de esta invitación",
            };
        }

        // Normaliza y descarta filas repetidas (mismo correo o teléfono) dentro de la misma carga.
        const seenEmails = new Set<string>();
        const seenPhones = new Set<string>();
        const rows = guests.flatMap((guest) => {
            const email = guest.email || null;
            const phone = guest.phone ? cleanPhoneNumber(guest.phone) : null;

            if ((email && seenEmails.has(email)) || (phone && seenPhones.has(phone))) {
                return [];
            }
            if (email) seenEmails.add(email);
            if (phone) seenPhones.add(phone);

            return [{ name: guest.name, email, phone, maxAttendees: guest.maxAttendees }];
        });

        const added = await prisma.$transaction(async (tx) => {
            const existingUsers = await tx.user.findMany({
                where: {
                    OR: [
                        { email: { in: [...seenEmails] } },
                        { phone: { in: [...seenPhones] } },
                    ],
                },
                select: { id: true, email: true, phone: true },
            });

            const findUser = (
                users: typeof existingUsers,
                row: (typeof rows)[number]
            ) =>
                users.find(
                    (user) =>
                        (row.email !== null && user.email === row.email) ||
                        (row.phone !== null && user.phone === row.phone)
                );

            const missingRows = rows.filter((row) => !findUser(existingUsers, row));
            const createdUsers = missingRows.length
                ? await tx.user.createManyAndReturn({
                      data: missingRows.map((row) => ({
                          name: row.name,
                          email: row.email,
                          phone: row.phone,
                          role: Role.GUEST,
                      })),
                      select: { id: true, email: true, phone: true },
                  })
                : [];

            const allUsers = [...existingUsers, ...createdUsers];
            const attendanceByGuest = new Map<number, number>();
            for (const row of rows) {
                const user = findUser(allUsers, row);
                if (user && !attendanceByGuest.has(user.id)) {
                    attendanceByGuest.set(user.id, row.maxAttendees);
                }
            }

            const { count } = await tx.attendance.createMany({
                data: [...attendanceByGuest].map(([guestId, maxAttendees]) => ({
                    invitationId,
                    guestId,
                    maxAttendees,
                })),
                skipDuplicates: true,
            });

            return count;
        });

        revalidatePath(`/invitations/${invitationId}/guests`);
        revalidatePath("/invitations");

        const skipped = guests.length - added;
        const skippedNote =
            skipped === 0
                ? ""
                : skipped === 1
                  ? " (1 ya estaba o venía repetido)"
                  : ` (${skipped} ya estaban o venían repetidos)`;

        return {
            ok: true,
            message:
                added === 0
                    ? "Esos invitados ya estaban en la lista"
                    : `${added === 1 ? "Se agregó 1 invitado" : `Se agregaron ${added} invitados`}${skippedNote}`,
            data: { added, skipped },
        };
    } catch (error: unknown) {
        console.error("[IMPORT_GUESTS_ERROR]:", error);
        return {
            ok: false,
            message: "Error al agregar los invitados",
        };
    }
};

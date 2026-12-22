'use server';

import { randomBytes } from "crypto";
import bcryptjs from "bcryptjs";
import { after } from "next/server";
import { Role } from "@prisma/client";
import { revalidatePath } from "next/cache";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { userSchema } from "@/schema/user.schema";
import { createPasswordResetTokenAction } from "@/actions/auth/token.actions";
import { sendSetPasswordEmail, sendWelcomeEmail } from "@/utils/sendEmail";
import { sendWhatsApp } from "@/utils/send-whatsapp";
import { cleanPhoneNumber } from "@/utils/whatsapp";
import {
    buildSetPasswordWhatsAppMessage,
    buildWelcomeWhatsAppMessage,
} from "@/utils/whatsapp/templates";

const safeUserSelect = {
    id: true,
    name: true,
    email: true,
    phone: true,
    gender: true,
    role: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
} as const;

export const createUpdateUser = async (data: unknown) => {
    const parsedData = userSchema.safeParse(data);

    if (!parsedData.success) {
        return {
            ok: false,
            message: parsedData.error.issues[0]?.message || "Información de usuario inválida",
        };
    }

    try {
        const session = await auth();
        const sessionUserId = Number(session?.user?.id);
        const isAuthenticated =
            Boolean(session?.user) && Number.isInteger(sessionUserId) && sessionUserId > 0;
        const isAdmin = isAuthenticated && session?.user?.role === Role.ADMIN;

        const id = parsedData.data.id;
        const cleanName = parsedData.data.name.trim();
        const cleanEmail = parsedData.data.email?.trim().toLowerCase() || null;
        const cleanPhone = parsedData.data.phone ? cleanPhoneNumber(parsedData.data.phone) : null;
        const rawPassword = parsedData.data.password?.trim() || null;
        const gender = parsedData.data.gender ?? null;
        const isActive = parsedData.data.isActive;

        // Seguridad: solo administradores pueden asignar rol ADMIN.
        let finalRole = parsedData.data.role || Role.GUEST;
        if (finalRole === Role.ADMIN && !isAdmin) {
            finalRole = Role.USER;
        }

        // Caso 1: Edición de usuario existente (requiere sesión y ser ADMIN o el propio dueño).
        if (id !== undefined) {
            if (!isAuthenticated || (!isAdmin && sessionUserId !== id)) {
                return {
                    ok: false,
                    message: "No tienes permisos para modificar esta cuenta",
                };
            }
        } else if (finalRole === Role.GUEST && !isAuthenticated) {
            return {
                ok: false,
                message: "No tienes permisos para registrar invitados",
            };
        }

        const hashedPassword = rawPassword ? await bcryptjs.hash(rawPassword, 10) : null;

        const result = await prisma.$transaction(async (tx) => {
            // Caso 1: Edición
            if (id !== undefined) {
                const existingUser = await tx.user.findUnique({
                    where: { id },
                    select: { id: true, email: true, phone: true },
                });

                if (!existingUser) {
                    return {
                        ok: false as const,
                        message: "El usuario especificado no existe",
                    };
                }

                if (cleanEmail && cleanEmail !== existingUser.email) {
                    const emailConflict = await tx.user.findFirst({
                        where: { email: cleanEmail, id: { not: id } },
                        select: { id: true },
                    });
                    if (emailConflict) {
                        return {
                            ok: false as const,
                            message: "El correo electrónico ya está en uso por otra cuenta",
                        };
                    }
                }

                if (cleanPhone && cleanPhone !== existingUser.phone) {
                    const phoneConflict = await tx.user.findFirst({
                        where: { phone: cleanPhone, id: { not: id } },
                        select: { id: true },
                    });
                    if (phoneConflict) {
                        return {
                            ok: false as const,
                            message: "El número de teléfono ya está en uso por otra cuenta",
                        };
                    }
                }

                const updatedUser = await tx.user.update({
                    where: { id },
                    data: {
                        name: cleanName,
                        email: cleanEmail,
                        phone: cleanPhone,
                        gender,
                        ...(hashedPassword ? { password: hashedPassword } : {}),
                        ...(isAdmin ? { role: finalRole } : {}),
                        ...(isAdmin && isActive !== undefined ? { isActive } : {}),
                    },
                    select: {
                        ...safeUserSelect,
                        password: true,
                    },
                });

                const { password: updatedPassword, ...safeUser } = updatedUser;

                return {
                    ok: true as const,
                    user: safeUser,
                    message: "Usuario actualizado correctamente",
                    isNew: false,
                    hasPassword: Boolean(updatedPassword),
                };
            }

            // Caso 2: Creación o upgrade limpio GUEST -> USER
            const [existingByEmail, existingByPhone] = await Promise.all([
                cleanEmail
                    ? tx.user.findFirst({
                          where: { email: cleanEmail },
                          select: {
                              id: true,
                              email: true,
                              phone: true,
                              role: true,
                              isActive: true,
                              password: true,
                          },
                      })
                    : Promise.resolve(null),
                cleanPhone
                    ? tx.user.findFirst({
                          where: { phone: cleanPhone },
                          select: {
                              id: true,
                              email: true,
                              phone: true,
                              role: true,
                              isActive: true,
                              password: true,
                          },
                      })
                    : Promise.resolve(null),
            ]);

            if (existingByEmail && existingByPhone && existingByEmail.id !== existingByPhone.id) {
                return {
                    ok: false as const,
                    message: "El correo electrónico y el teléfono pertenecen a cuentas distintas.",
                };
            }

            const existingMatch = existingByEmail ?? existingByPhone;

            if (existingMatch) {
                // Upgrade limpio: un invitado previo (GUEST activo sin contraseña) crea su cuenta SaaS.
                const canUpgradeGuest =
                    finalRole === Role.USER &&
                    !isAdmin &&
                    existingMatch.role === Role.GUEST &&
                    existingMatch.isActive &&
                    !existingMatch.password &&
                    hashedPassword !== null;

                if (canUpgradeGuest) {
                    const upgradedUser = await tx.user.update({
                        where: { id: existingMatch.id },
                        data: {
                            name: cleanName,
                            email: cleanEmail ?? existingMatch.email,
                            phone: cleanPhone ?? existingMatch.phone,
                            password: hashedPassword,
                            gender,
                            role: Role.USER,
                            isActive: true,
                        },
                        select: safeUserSelect,
                    });

                    return {
                        ok: true as const,
                        user: upgradedUser,
                        message: "Cuenta creada exitosamente",
                        isNew: true,
                        hasPassword: true,
                    };
                }

                // Un anfitrión autenticado (ADMIN o USER) puede reutilizar un GUEST existente.
                if (
                    finalRole === Role.GUEST &&
                    isAuthenticated &&
                    existingMatch.role === Role.GUEST
                ) {
                    const reusedGuest = await tx.user.findUnique({
                        where: { id: existingMatch.id },
                        select: safeUserSelect,
                    });

                    if (reusedGuest) {
                        return {
                            ok: true as const,
                            user: reusedGuest,
                            message: "Invitado existente recuperado",
                            isNew: false,
                            hasPassword: false,
                        };
                    }
                }

                return {
                    ok: false as const,
                    message: existingByEmail
                        ? "Ya existe una cuenta registrada con este correo electrónico."
                        : "Ya existe una cuenta registrada con este número de teléfono.",
                };
            }

            const newUser = await tx.user.create({
                data: {
                    name: cleanName,
                    email: cleanEmail,
                    phone: cleanPhone,
                    password: hashedPassword,
                    gender,
                    role: finalRole,
                    isActive: true,
                },
                select: safeUserSelect,
            });

            return {
                ok: true as const,
                user: newUser,
                message: "Usuario creado correctamente",
                isNew: true,
                hasPassword: Boolean(hashedPassword),
            };
        });

        if (!result.ok) {
            return {
                ok: false,
                message: result.message,
            };
        }

        const { user, isNew, hasPassword } = result;

        // Envíos de notificaciones en segundo plano
        if (isNew) {
            after(async () => {
                try {
                    if (user.role === Role.GUEST) {
                        return;
                    }

                    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://invitta.link";

                    if (!hasPassword) {
                        const token = randomBytes(32).toString("hex");
                        const expirationDate = new Date(Date.now() + 24 * 60 * 60 * 1000);

                        await createPasswordResetTokenAction(user.id, token, expirationDate);
                        const setPasswordLink = `${appUrl}/auth/set-password?token=${token}`;

                        if (user.email) {
                            await sendSetPasswordEmail({
                                to: user.email,
                                token,
                                name: user.name,
                            });
                        }

                        if (user.phone) {
                            const whatsappMessage = buildSetPasswordWhatsAppMessage(user.name, setPasswordLink);
                            await sendWhatsApp(user.phone, whatsappMessage);
                        }
                    } else {
                        if (user.email) {
                            await sendWelcomeEmail({
                                to: user.email,
                                name: user.name,
                            });
                        }

                        if (user.phone) {
                            const welcomeWhatsapp = buildWelcomeWhatsAppMessage(user.name);
                            await sendWhatsApp(user.phone, welcomeWhatsapp);
                        }
                    }
                } catch (notificationError) {
                    console.error("[CREATE_USER_NOTIFICATION_ERROR]:", notificationError);
                }
            });
        }

        revalidatePath("/users");

        return {
            ok: true,
            data: user,
            message: result.message,
        };
    } catch (error: unknown) {
        console.error("[CREATE_UPDATE_USER_ERROR]:", error);
        return {
            ok: false,
            message: "Error al crear o actualizar el usuario",
        };
    }
};

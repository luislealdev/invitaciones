"use server";

import { revalidatePath } from "next/cache";
import { InvitationStatus, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { invitationSchema } from "@/schema/invitation.schema";
import { toInputJsonValue } from "@/schema/json.schema";
import { generateSlug, RESERVED_SLUGS } from "@/utils/utils";
import {
    DEFAULT_TIMEZONE,
    isValidTimeZone,
    parseDateTimeInTimeZone,
} from "@/utils/format-date";

export const createUpdateInvitation = async (data: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return {
            ok: false,
            message: "No tienes permisos para gestionar invitaciones",
        };
    }

    const parsedData = invitationSchema.safeParse(data);
    if (!parsedData.success) {
        return {
            ok: false,
            message: parsedData.error.issues[0]?.message || "Información de invitación inválida",
        };
    }

    try {
        const isAdmin = session.user.role === Role.ADMIN;
        const {
            id,
            userId,
            templateId,
            name,
            slug,
            eventType,
            eventDate,
            timezone,
            soundtrack,
            theme,
            status,
            blocks,
        } = parsedData.data;

        const cleanTimezone = timezone?.trim() || DEFAULT_TIMEZONE;
        if (!isValidTimeZone(cleanTimezone)) {
            return {
                ok: false,
                message: "La zona horaria especificada no es válida",
            };
        }

        let parsedEventDate: Date | null | undefined = undefined;
        if (eventDate === null || (typeof eventDate === "string" && eventDate.trim() === "")) {
            parsedEventDate = null;
        } else if (eventDate !== undefined) {
            const resolvedDate = parseDateTimeInTimeZone(eventDate, cleanTimezone);
            if (!resolvedDate) {
                return {
                    ok: false,
                    message: "La fecha del evento no es válida",
                };
            }
            parsedEventDate = resolvedDate;
        }

        const cleanName = name.trim();
        const cleanSlug = generateSlug(slug?.trim() || cleanName);
        if (!cleanSlug) {
            return {
                ok: false,
                message: "No se pudo generar un slug válido para la invitación",
            };
        }

        if (RESERVED_SLUGS.has(cleanSlug)) {
            return {
                ok: false,
                message: "Ese enlace está reservado por la plataforma, elige otro",
            };
        }

        const cleanSoundtrack = soundtrack?.trim() || null;

        const result = await prisma.$transaction(async (tx) => {
            if (id) {
                const existing = await tx.invitation.findUnique({
                    where: { id },
                    include: {
                        blocks: {
                            select: { id: true },
                        },
                    },
                });

                if (!existing) {
                    return {
                        ok: false as const,
                        message: "La invitación especificada no existe",
                    };
                }

                if (!isAdmin && existing.userId !== sessionUserId) {
                    return {
                        ok: false as const,
                        message: "No tienes permisos para modificar esta invitación",
                    };
                }

                if (isAdmin && userId !== undefined && userId !== existing.userId) {
                    const targetUser = await tx.user.findUnique({
                        where: { id: userId },
                        select: { id: true, isActive: true },
                    });

                    if (!targetUser || !targetUser.isActive) {
                        return {
                            ok: false as const,
                            message: "El usuario asignado no existe o está inactivo",
                        };
                    }
                }

                if (templateId !== existing.templateId) {
                    const targetTemplate = await tx.template.findUnique({
                        where: { id: templateId },
                        select: { id: true, isActive: true },
                    });

                    if (!targetTemplate || !targetTemplate.isActive) {
                        return {
                            ok: false as const,
                            message: "La plantilla seleccionada no existe o está inactiva",
                        };
                    }
                }

                if (cleanSlug !== existing.slug) {
                    const slugConflict = await tx.invitation.findFirst({
                        where: {
                            slug: cleanSlug,
                            id: { not: id },
                        },
                        select: { id: true },
                    });

                    if (slugConflict) {
                        return {
                            ok: false as const,
                            message: "El slug ya está en uso por otra invitación",
                        };
                    }
                }

                if (blocks !== undefined) {
                    const existingBlockIds = new Set(existing.blocks.map((block) => block.id));
                    const seenIncomingIds = new Set<number>();

                    for (const block of blocks) {
                        if (block.id !== undefined) {
                            if (!existingBlockIds.has(block.id) || seenIncomingIds.has(block.id)) {
                                return {
                                    ok: false as const,
                                    message: "Uno de los bloques no pertenece a esta invitación",
                                };
                            }
                            seenIncomingIds.add(block.id);
                        }
                    }

                    const incomingIds = Array.from(seenIncomingIds);
                    await tx.invitationBlock.deleteMany({
                        where: {
                            invitationId: id,
                            ...(incomingIds.length > 0 ? { id: { notIn: incomingIds } } : {}),
                        },
                    });

                    for (const block of blocks) {
                        if (block.id !== undefined) {
                            await tx.invitationBlock.update({
                                where: { id: block.id },
                                data: {
                                    type: block.type,
                                    variant: block.variant,
                                    position: block.position,
                                    content: block.content,
                                    styles: block.styles,
                                    isVisible: block.isVisible,
                                },
                            });
                        } else {
                            await tx.invitationBlock.create({
                                data: {
                                    invitationId: id,
                                    type: block.type,
                                    variant: block.variant,
                                    position: block.position,
                                    content: block.content,
                                    styles: block.styles,
                                    isVisible: block.isVisible,
                                },
                            });
                        }
                    }
                }

                const shouldSetPublishedAt =
                    status === InvitationStatus.PUBLISHED && !existing.publishedAt;

                const updatedInvitation = await tx.invitation.update({
                    where: { id },
                    data: {
                        ...(isAdmin && userId !== undefined ? { userId } : {}),
                        templateId,
                        name: cleanName,
                        slug: cleanSlug,
                        eventType,
                        ...(parsedEventDate !== undefined ? { eventDate: parsedEventDate } : {}),
                        timezone: cleanTimezone,
                        ...(soundtrack !== undefined ? { soundtrack: cleanSoundtrack } : {}),
                        ...(theme !== undefined ? { theme } : {}),
                        ...(status !== undefined ? { status } : {}),
                        ...(shouldSetPublishedAt ? { publishedAt: new Date() } : {}),
                    },
                    include: {
                        blocks: {
                            orderBy: { position: "asc" },
                        },
                        template: true,
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                phone: true,
                                role: true,
                            },
                        },
                    },
                });

                return {
                    ok: true as const,
                    data: updatedInvitation,
                    message: "Invitación actualizada correctamente",
                };
            }

            const ownerId = isAdmin && userId !== undefined ? userId : sessionUserId;
            if (isAdmin && userId !== undefined) {
                const targetUser = await tx.user.findUnique({
                    where: { id: userId },
                    select: { id: true, isActive: true },
                });

                if (!targetUser || !targetUser.isActive) {
                    return {
                        ok: false as const,
                        message: "El usuario asignado no existe o está inactivo",
                    };
                }
            }

            const template = await tx.template.findUnique({
                where: { id: templateId },
                include: {
                    blocks: {
                        orderBy: { position: "asc" },
                    },
                },
            });

            if (!template || !template.isActive) {
                return {
                    ok: false as const,
                    message: "La plantilla seleccionada no existe o está inactiva",
                };
            }

            const slugConflict = await tx.invitation.findUnique({
                where: { slug: cleanSlug },
                select: { id: true },
            });

            if (slugConflict) {
                return {
                    ok: false as const,
                    message: "El slug ya está en uso por otra invitación",
                };
            }

            const blocksToCreate =
                blocks !== undefined
                    ? blocks.map((block) => ({
                          type: block.type,
                          variant: block.variant,
                          position: block.position,
                          content: block.content,
                          styles: block.styles,
                          isVisible: block.isVisible,
                      }))
                    : template.blocks.map((block) => ({
                          type: block.type,
                          variant: block.variant,
                          position: block.position,
                          content: toInputJsonValue(block.content),
                          styles: toInputJsonValue(block.styles),
                          isVisible: block.isVisible,
                      }));

            const finalTheme = theme ?? toInputJsonValue(template.theme);
            const finalStatus = status ?? InvitationStatus.DRAFT;
            const publishedAt = finalStatus === InvitationStatus.PUBLISHED ? new Date() : null;

            const newInvitation = await tx.invitation.create({
                data: {
                    userId: ownerId,
                    templateId: template.id,
                    name: cleanName,
                    slug: cleanSlug,
                    eventType,
                    eventDate: parsedEventDate ?? null,
                    timezone: cleanTimezone,
                    soundtrack: cleanSoundtrack,
                    theme: finalTheme,
                    status: finalStatus,
                    publishedAt,
                    ...(blocksToCreate.length > 0
                        ? {
                              blocks: {
                                  create: blocksToCreate,
                              },
                          }
                        : {}),
                },
                include: {
                    blocks: {
                        orderBy: { position: "asc" },
                    },
                    template: true,
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true,
                            role: true,
                        },
                    },
                },
            });

            return {
                ok: true as const,
                data: newInvitation,
                message: "Invitación creada correctamente",
            };
        });

        if (!result.ok) {
            return {
                ok: false,
                message: result.message,
            };
        }

        revalidatePath("/");
        revalidatePath("/invitations");
        revalidatePath("/messages");

        return {
            ok: true,
            data: result.data,
            message: result.message,
        };
    } catch (error: unknown) {
        console.error("[CREATE_UPDATE_INVITATION_ERROR]:", error);
        return {
            ok: false,
            message: "Error al crear o actualizar la invitación",
        };
    }
};

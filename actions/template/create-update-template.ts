"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { templateSchema } from "@/schema/template.schema";
import { generateSlug } from "@/utils/utils";

export const createUpdateTemplate = async (data: unknown) => {
    const session = await auth();
    if (!session?.user || session.user.role !== Role.ADMIN) {
        return {
            ok: false,
            message: "No tienes permisos para gestionar plantillas",
        };
    }

    const parsedData = templateSchema.safeParse(data);
    if (!parsedData.success) {
        return {
            ok: false,
            message: parsedData.error.issues[0]?.message || "Información de plantilla inválida",
        };
    }

    try {
        const {
            id,
            name,
            slug,
            description,
            previewUrl,
            eventType,
            theme,
            isActive,
            blocks,
        } = parsedData.data;

        const cleanName = name.trim();
        const cleanSlug = generateSlug(slug?.trim() || cleanName);
        if (!cleanSlug) {
            return {
                ok: false,
                message: "No se pudo generar un slug válido para la plantilla",
            };
        }

        const cleanDescription = description?.trim() || null;
        const cleanPreviewUrl = previewUrl?.trim() || null;

        const result = await prisma.$transaction(async (tx) => {
            if (id) {
                const existing = await tx.template.findUnique({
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
                        message: "La plantilla especificada no existe",
                    };
                }

                if (cleanSlug !== existing.slug) {
                    const slugConflict = await tx.template.findFirst({
                        where: {
                            slug: cleanSlug,
                            id: { not: id },
                        },
                        select: { id: true },
                    });

                    if (slugConflict) {
                        return {
                            ok: false as const,
                            message: "El slug ya está en uso por otra plantilla",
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
                                    message: "Uno de los bloques no pertenece a esta plantilla",
                                };
                            }
                            seenIncomingIds.add(block.id);
                        }
                    }

                    const incomingIds = Array.from(seenIncomingIds);
                    await tx.templateBlock.deleteMany({
                        where: {
                            templateId: id,
                            ...(incomingIds.length > 0 ? { id: { notIn: incomingIds } } : {}),
                        },
                    });

                    for (const block of blocks) {
                        if (block.id !== undefined) {
                            await tx.templateBlock.update({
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
                            await tx.templateBlock.create({
                                data: {
                                    templateId: id,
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

                const updatedTemplate = await tx.template.update({
                    where: { id },
                    data: {
                        name: cleanName,
                        slug: cleanSlug,
                        description: cleanDescription,
                        previewUrl: cleanPreviewUrl,
                        eventType,
                        ...(theme !== undefined ? { theme } : {}),
                        ...(isActive !== undefined ? { isActive } : {}),
                    },
                    include: {
                        blocks: {
                            orderBy: { position: "asc" },
                        },
                    },
                });

                return {
                    ok: true as const,
                    data: updatedTemplate,
                    message: "Plantilla actualizada correctamente",
                };
            }

            const slugConflict = await tx.template.findUnique({
                where: { slug: cleanSlug },
                select: { id: true },
            });

            if (slugConflict) {
                return {
                    ok: false as const,
                    message: "El slug ya está en uso por otra plantilla",
                };
            }

            const newTemplate = await tx.template.create({
                data: {
                    name: cleanName,
                    slug: cleanSlug,
                    description: cleanDescription,
                    previewUrl: cleanPreviewUrl,
                    eventType,
                    theme: theme ?? {},
                    isActive: isActive ?? true,
                    ...(blocks && blocks.length > 0
                        ? {
                              blocks: {
                                  create: blocks.map((block) => ({
                                      type: block.type,
                                      variant: block.variant,
                                      position: block.position,
                                      content: block.content,
                                      styles: block.styles,
                                      isVisible: block.isVisible,
                                  })),
                              },
                          }
                        : {}),
                },
                include: {
                    blocks: {
                        orderBy: { position: "asc" },
                    },
                },
            });

            return {
                ok: true as const,
                data: newTemplate,
                message: "Plantilla creada correctamente",
            };
        });

        if (!result.ok) {
            return {
                ok: false,
                message: result.message,
            };
        }

        revalidatePath("/templates");

        return {
            ok: true,
            data: result.data,
            message: result.message,
        };
    } catch (error: unknown) {
        console.error("[CREATE_UPDATE_TEMPLATE_ERROR]:", error);
        return {
            ok: false,
            message: "Error al crear o actualizar la plantilla",
        };
    }
};

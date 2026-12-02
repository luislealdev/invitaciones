"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import {
    CITLA_TEMPLATE_PRESET,
    CITLA_TEMPLATE_SLUG,
} from "@/lib/templates/citla-preset";

export const seedCitlaTemplate = async () => {
    const session = await auth();
    if (!session?.user || session.user.role !== Role.ADMIN) {
        return {
            ok: false,
            message: "Solo un administrador puede cargar la plantilla inicial",
        };
    }

    try {
        const existing = await prisma.template.findUnique({
            where: { slug: CITLA_TEMPLATE_SLUG },
            include: {
                blocks: {
                    orderBy: { position: "asc" },
                },
            },
        });

        if (existing) {
            if (!existing.isActive) {
                const reactivated = await prisma.template.update({
                    where: { id: existing.id },
                    data: { isActive: true },
                    include: {
                        blocks: {
                            orderBy: { position: "asc" },
                        },
                    },
                });

                revalidatePath("/templates");

                return {
                    ok: true,
                    data: reactivated,
                    message: "Plantilla base de Citla reactivada correctamente",
                };
            }

            return {
                ok: true,
                data: existing,
                message: "La plantilla base de Citla ya está cargada",
            };
        }

        const created = await prisma.$transaction(async (tx) => {
            return tx.template.create({
                data: {
                    name: CITLA_TEMPLATE_PRESET.name,
                    slug: CITLA_TEMPLATE_PRESET.slug,
                    description: CITLA_TEMPLATE_PRESET.description,
                    previewUrl: CITLA_TEMPLATE_PRESET.previewUrl,
                    eventType: CITLA_TEMPLATE_PRESET.eventType,
                    theme: CITLA_TEMPLATE_PRESET.theme,
                    isActive: true,
                    blocks: {
                        create: CITLA_TEMPLATE_PRESET.blocks.map((block) => ({
                            type: block.type,
                            variant: block.variant,
                            position: block.position,
                            content: block.content,
                            styles: block.styles,
                            isVisible: block.isVisible,
                        })),
                    },
                },
                include: {
                    blocks: {
                        orderBy: { position: "asc" },
                    },
                },
            });
        });

        revalidatePath("/templates");

        return {
            ok: true,
            data: created,
            message: "Plantilla inicial de Citla cargada exitosamente",
        };
    } catch (error: unknown) {
        console.error("[SEED_CITLA_TEMPLATE_ERROR]:", error);
        return {
            ok: false,
            message: "Error al cargar la plantilla inicial",
        };
    }
};

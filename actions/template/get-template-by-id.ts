"use server";

import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { positiveIdSchema } from "@/schema/json.schema";

export const getTemplateById = async (id: unknown) => {
    const session = await auth();
    if (!session?.user || session.user.role !== Role.ADMIN) {
        return {
            ok: false,
            message: "No tienes permisos para editar plantillas",
            data: null,
        };
    }

    const parsedId = positiveIdSchema.safeParse(id);
    if (!parsedId.success) {
        return {
            ok: false,
            message: parsedId.error.issues[0]?.message || "Identificador de plantilla inválido",
            data: null,
        };
    }

    try {
        const template = await prisma.template.findUnique({
            where: { id: parsedId.data },
            include: {
                blocks: {
                    orderBy: { position: "asc" },
                },
            },
        });

        if (!template) {
            return {
                ok: false,
                message: "La plantilla especificada no existe",
                data: null,
            };
        }

        return {
            ok: true,
            message: "Plantilla obtenida exitosamente",
            data: template,
        };
    } catch (error: unknown) {
        console.error("[GET_TEMPLATE_BY_ID_ERROR]:", error);
        return {
            ok: false,
            message: "Error al obtener la plantilla",
            data: null,
        };
    }
};

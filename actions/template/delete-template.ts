"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { positiveIdSchema } from "@/schema/json.schema";

export const deleteTemplate = async (id: unknown) => {
    const session = await auth();
    if (!session?.user || session.user.role !== Role.ADMIN) {
        return {
            ok: false,
            message: "No tienes permisos para eliminar plantillas",
        };
    }

    const parsedId = positiveIdSchema.safeParse(id);
    if (!parsedId.success) {
        return {
            ok: false,
            message: parsedId.error.issues[0]?.message || "Identificador de plantilla inválido",
        };
    }

    try {
        const existing = await prisma.template.findUnique({
            where: { id: parsedId.data },
            select: { id: true, isActive: true },
        });

        if (!existing) {
            return {
                ok: false,
                message: "La plantilla especificada no existe",
            };
        }

        if (!existing.isActive) {
            return {
                ok: false,
                message: "La plantilla ya se encuentra desactivada",
            };
        }

        await prisma.template.update({
            where: { id: parsedId.data },
            data: { isActive: false },
        });

        revalidatePath("/templates");

        return {
            ok: true,
            message: "Plantilla desactivada exitosamente",
        };
    } catch (error: unknown) {
        console.error("[DELETE_TEMPLATE_ERROR]:", error);
        return {
            ok: false,
            message: "Error al desactivar la plantilla",
        };
    }
};

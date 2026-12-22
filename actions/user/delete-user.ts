"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { positiveIdSchema } from "@/schema/json.schema";

export const deleteUser = async (id: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);

    if (!session?.user || session.user.role !== Role.ADMIN) {
        return {
            ok: false,
            message: "No tienes permisos para eliminar usuarios",
        };
    }

    const parsedId = positiveIdSchema.safeParse(id);
    if (!parsedId.success) {
        return {
            ok: false,
            message: parsedId.error.issues[0]?.message || "Identificador de usuario inválido",
        };
    }

    if (sessionUserId === parsedId.data) {
        return {
            ok: false,
            message: "No puedes desactivar tu propia cuenta",
        };
    }

    try {
        const existing = await prisma.user.findUnique({
            where: { id: parsedId.data },
            select: { id: true, isActive: true },
        });

        if (!existing) {
            return {
                ok: false,
                message: "El usuario especificado no existe",
            };
        }

        if (!existing.isActive) {
            return {
                ok: false,
                message: "El usuario ya se encuentra inactivo",
            };
        }

        await prisma.user.update({
            where: { id: parsedId.data },
            data: { isActive: false },
        });

        revalidatePath("/users");

        return {
            ok: true,
            message: "Usuario eliminado exitosamente",
        };
    } catch (error: unknown) {
        console.error("[DELETE_USER_ERROR]:", error);
        return {
            ok: false,
            message: "Error al eliminar usuario",
        };
    }
};

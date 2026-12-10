"use server";

import { after } from "next/server";
import { AssetType, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { destroyCloudinaryAsset } from "@/lib/cloudinary";
import { positiveIdSchema } from "@/schema/json.schema";

// Quita el archivo de la biblioteca y lo borra de Cloudinary (en segundo plano).
// Se conserva el registro desactivado como historial. Ninguna ruta renderiza la biblioteca en el servidor.
export const deleteAsset = async (id: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No tienes permisos para eliminar archivos" };
    }

    const parsedId = positiveIdSchema.safeParse(id);
    if (!parsedId.success) {
        return { ok: false, message: parsedId.error.issues[0]?.message || "Identificador inválido" };
    }

    try {
        const asset = await prisma.asset.findFirst({
            where: { id: parsedId.data, userId: sessionUserId, isActive: true },
            select: { publicId: true, type: true },
        });

        if (!asset) {
            return { ok: false, message: "El archivo no existe en tu biblioteca" };
        }

        await prisma.asset.update({ where: { id: parsedId.data }, data: { isActive: false } });

        after(async () => {
            const destroyed = await destroyCloudinaryAsset(
                asset.publicId,
                asset.type === AssetType.IMAGE ? "image" : "video"
            ).catch(() => false);
            if (!destroyed) {
                console.warn("[DELETE_ASSET]: no se pudo borrar de Cloudinary", asset.publicId);
            }
        });

        return { ok: true, message: "Archivo eliminado de tu biblioteca" };
    } catch (error: unknown) {
        console.error("[DELETE_ASSET_ERROR]:", error);
        return { ok: false, message: "Error al eliminar el archivo" };
    }
};

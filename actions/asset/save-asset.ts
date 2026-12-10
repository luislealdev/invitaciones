"use server";

import { Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { getCloudinaryConfig, getUserAssetFolder, isValidUploadResponse } from "@/lib/cloudinary";
import { ASSET_UPLOAD_RULES, saveAssetSchema } from "@/schema/asset.schema";

// Registra en la biblioteca del usuario un archivo recién subido a Cloudinary.
// Ninguna ruta renderiza la biblioteca en el servidor (se consulta desde el editor), por eso no se revalida.
export const saveAsset = async (data: unknown) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No tienes permisos para guardar archivos", data: null };
    }

    const parsedData = saveAssetSchema.safeParse(data);
    if (!parsedData.success) {
        return {
            ok: false,
            message: parsedData.error.issues[0]?.message || "Datos del archivo inválidos",
            data: null,
        };
    }

    const config = getCloudinaryConfig();
    if (!config) {
        return { ok: false, message: "La subida de archivos aún no está configurada", data: null };
    }

    const { kind, publicId, version, signature, url, format, bytes } = parsedData.data;

    // Solo se aceptan subidas auténticas de Cloudinary hechas en la carpeta del propio usuario.
    const isOwnUpload =
        publicId.startsWith(`${getUserAssetFolder(sessionUserId)}/`) &&
        url.includes(`/${config.cloudName}/`) &&
        isValidUploadResponse(publicId, version, signature, config.apiSecret);

    if (!isOwnUpload) {
        return { ok: false, message: "No se pudo verificar el archivo subido", data: null };
    }

    try {
        const asset = await prisma.asset.upsert({
            where: { publicId },
            update: { isActive: true },
            create: {
                userId: sessionUserId,
                publicId,
                url,
                type: ASSET_UPLOAD_RULES[kind].type,
                format: format ?? null,
                bytes,
            },
        });

        return { ok: true, message: "Archivo guardado en tu biblioteca", data: asset };
    } catch (error: unknown) {
        console.error("[SAVE_ASSET_ERROR]:", error);
        return { ok: false, message: "Error al guardar el archivo en tu biblioteca", data: null };
    }
};

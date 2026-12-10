"use server";

import { Role } from "@prisma/client";

import { auth } from "@/auth.config";
import { getCloudinaryConfig, getUserAssetFolder, signCloudinaryParams } from "@/lib/cloudinary";
import { ASSET_UPLOAD_RULES, assetUploadSchema } from "@/schema/asset.schema";

// Firma una subida directa navegador → Cloudinary. La carpeta y los formatos van firmados,
// así el cliente no puede subir a la carpeta de otro usuario ni otro tipo de archivo.
export const getUploadSignature = async (data: unknown) => {
    try {
        const session = await auth();
        const sessionUserId = Number(session?.user?.id);
        const isAllowedRole =
            session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

        if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
            return {
                ok: false,
                message: "No tienes permisos para subir archivos",
                data: null,
            };
        }

        const parsedData = assetUploadSchema.safeParse(data);
        if (!parsedData.success) {
            return {
                ok: false,
                message: parsedData.error.issues[0]?.message || "Archivo inválido",
                data: null,
            };
        }

        const config = getCloudinaryConfig();
        if (!config) {
            console.warn("[GET_UPLOAD_SIGNATURE]: faltan variables CLOUDINARY_*");
            return {
                ok: false,
                message: "La subida de archivos aún no está configurada",
                data: null,
            };
        }

        const rules = ASSET_UPLOAD_RULES[parsedData.data.kind];
        const params = {
            allowed_formats: rules.formats,
            folder: getUserAssetFolder(sessionUserId),
            timestamp: Math.round(Date.now() / 1000),
        };

        return {
            ok: true,
            message: "Firma generada exitosamente",
            data: {
                ...params,
                cloudName: config.cloudName,
                apiKey: config.apiKey,
                resourceType: rules.resourceType,
                signature: signCloudinaryParams(params, config.apiSecret),
            },
        };
    } catch (error: unknown) {
        console.error("[GET_UPLOAD_SIGNATURE_ERROR]:", error);
        return {
            ok: false,
            message: "Error al preparar la subida del archivo",
            data: null,
        };
    }
};

import { z } from "zod";
import { AssetType } from "@prisma/client";

const MB = 1024 * 1024;

// resourceType: Cloudinary agrupa el audio dentro del tipo "video".
export const ASSET_UPLOAD_RULES = {
    image: {
        type: AssetType.IMAGE,
        resourceType: "image",
        accept: "image/jpeg,image/png,image/webp,image/gif",
        formats: "jpg,jpeg,png,webp,gif",
        maxBytes: 10 * MB,
    },
    audio: {
        type: AssetType.AUDIO,
        resourceType: "video",
        accept: "audio/mpeg",
        formats: "mp3",
        maxBytes: 15 * MB,
    },
} as const;

export const assetKindSchema = z.enum(["image", "audio"]);

export const assetUploadSchema = z
    .object({
        kind: assetKindSchema,
        fileType: z.string().trim(),
        fileSize: z.number().int().positive("El archivo está vacío"),
    })
    .superRefine(({ kind, fileType, fileSize }, ctx) => {
        const rules = ASSET_UPLOAD_RULES[kind];

        if (!rules.accept.split(",").includes(fileType)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["fileType"],
                message: `Formato no permitido. Usa: ${rules.formats.replaceAll(",", ", ")}`,
            });
        }

        if (fileSize > rules.maxBytes) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["fileSize"],
                message: `El archivo supera el máximo de ${rules.maxBytes / MB} MB`,
            });
        }
    });

// Acepta rutas locales (/img/...) o enlaces http(s) directos al archivo.
export const assetUrlSchema = z
    .string()
    .trim()
    .refine(
        (value) => value === "" || value.startsWith("/") || /^https?:\/\/\S+$/i.test(value),
        "Usa un enlace que empiece con https:// o una ruta local como /img/foto.png"
    );

// Datos que devuelve Cloudinary tras la subida; la firma se verifica en el servidor.
export const saveAssetSchema = z.object({
    kind: assetKindSchema,
    publicId: z.string().trim().min(1).max(255),
    version: z.number().int().positive(),
    signature: z.string().regex(/^[a-f0-9]{40}$/, "Firma inválida"),
    url: z.string().url().startsWith("https://res.cloudinary.com/", "URL inválida"),
    format: z.string().trim().max(10).optional(),
    bytes: z.number().int().nonnegative(),
});

export type AssetKind = z.infer<typeof assetKindSchema>;
export type SaveAssetInput = z.infer<typeof saveAssetSchema>;
export type AssetUploadInput = z.infer<typeof assetUploadSchema>;

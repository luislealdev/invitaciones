import { z } from "zod";
import { BlockType, EventType } from "@prisma/client";
import { jsonObjectSchema } from "./json.schema";

export const templateBlockSchema = z.object({
    id: z.number().int().positive().optional(),
    templateId: z.number().int().positive().optional(),
    type: z.nativeEnum(BlockType),
    variant: z.string().trim().min(1, "La variante es requerida").default("default"),
    position: z.number().int().min(0, "La posición debe ser mayor o igual a 0"),
    content: jsonObjectSchema.optional().default({}),
    styles: jsonObjectSchema.optional().default({}),
    isVisible: z.boolean().default(true),
});

export const templateSchema = z.object({
    id: z.number().int().positive().optional(),
    name: z
        .string()
        .trim()
        .min(1, "El nombre es requerido")
        .max(100, "El nombre debe tener máximo 100 caracteres"),
    slug: z
        .string()
        .trim()
        .max(100, "El slug debe tener máximo 100 caracteres")
        .optional(),
    description: z.string().trim().optional().nullable(),
    previewUrl: z
        .string()
        .trim()
        .url("La URL de vista previa no es válida")
        .optional()
        .or(z.literal(""))
        .nullable(),
    eventType: z.nativeEnum(EventType),
    theme: jsonObjectSchema.optional(),
    isActive: z.boolean().optional(),
    blocks: z.array(templateBlockSchema).optional(),
});

export type TemplateSchema = z.infer<typeof templateSchema>;
export type TemplateBlockSchema = z.infer<typeof templateBlockSchema>;

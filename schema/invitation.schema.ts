import { z } from "zod";
import { BlockType, DeliveryChannel, EventType, InvitationStatus } from "@prisma/client";
import { jsonObjectSchema, positiveIdSchema } from "./json.schema";
import { assetUrlSchema } from "./asset.schema";

export const invitationBlockSchema = z.object({
    id: z.number().int().positive().optional(),
    invitationId: z.number().int().positive().optional(),
    type: z.nativeEnum(BlockType),
    variant: z.string().trim().min(1, "La variante es requerida").default("default"),
    position: z.number().int().min(0, "La posición debe ser mayor o igual a 0"),
    content: jsonObjectSchema.optional().default({}),
    styles: jsonObjectSchema.optional().default({}),
    isVisible: z.boolean().default(true),
});

export const invitationSchema = z.object({
    id: z.number().int().positive().optional(),
    userId: z.number().int().positive().optional(),
    templateId: z.number().int().positive("La plantilla es requerida"),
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
    eventType: z.nativeEnum(EventType),
    eventDate: z.union([z.date(), z.string()]).optional().nullable(),
    timezone: z.string().trim().min(1, "La zona horaria no puede estar vacía").optional(),
    soundtrack: assetUrlSchema.optional().nullable(),
    theme: jsonObjectSchema.optional(),
    status: z.nativeEnum(InvitationStatus).optional(),
    blocks: z.array(invitationBlockSchema).optional(),
});

export const invitationSlugSchema = z
    .string({ invalid_type_error: "El enlace de la invitación no es válido" })
    .trim()
    .min(1, "El enlace de la invitación es requerido")
    .max(100, "El enlace de la invitación no es válido")
    .regex(/^[a-z0-9-]+$/, "El enlace de la invitación no es válido");

export const invitationMessagesSchema = z.object({
    invitationId: positiveIdSchema,
    whatsappMessage: z
        .string()
        .trim()
        .min(1, "Escribe el mensaje de WhatsApp")
        .max(1000, "El mensaje debe tener máximo 1000 caracteres")
        .refine((value) => value.includes("{link}"), "Incluye {link} para que el invitado pueda abrir su invitación"),
    emailSubject: z
        .string()
        .trim()
        .min(1, "Escribe el asunto del correo")
        .max(150, "El asunto debe tener máximo 150 caracteres"),
    emailMessage: z
        .string()
        .trim()
        .min(1, "Escribe el mensaje del correo")
        .max(3000, "El mensaje debe tener máximo 3000 caracteres"),
});

// Un lote pequeño por llamada: WhatsApp necesita pausas entre mensajes y la acción no debe tardar demasiado.
export const sendInvitationsSchema = z.object({
    invitationId: positiveIdSchema,
    channel: z.nativeEnum(DeliveryChannel),
    attendanceIds: z.array(positiveIdSchema).min(1, "Selecciona al menos un invitado").max(10, "Envía máximo 10 invitaciones por lote"),
});

export const sendingTargetsSchema = z.object({
    invitationId: positiveIdSchema,
    channel: z.nativeEnum(DeliveryChannel),
    onlyUnsent: z.boolean(),
});

export type InvitationSchema = z.infer<typeof invitationSchema>;
export type InvitationMessagesInput = z.infer<typeof invitationMessagesSchema>;
export type InvitationBlockSchema = z.infer<typeof invitationBlockSchema>;

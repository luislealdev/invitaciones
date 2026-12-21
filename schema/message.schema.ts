import { z } from "zod";

export const messageSchema = z.object({
    id: z.number().int().positive().optional(),
    name: z
        .string()
        .trim()
        .min(1, "El nombre es requerido")
        .max(100, "El nombre debe tener máximo 100 caracteres"),
    content: z
        .string()
        .trim()
        .min(1, "El contenido es requerido")
        .max(500, "El contenido debe tener máximo 500 caracteres"),
    invitationId: z.number().int().positive("La invitación es requerida"),
    guestId: z.number().int().positive().optional().nullable(),
    attendanceId: z.number().int().positive().optional().nullable(),
    isActive: z.boolean().optional(),
});

export type MessageFormData = z.infer<typeof messageSchema>;

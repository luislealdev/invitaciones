import { z } from "zod";

export const whatsappTestSchema = z.object({
    phone: z
        .string()
        .trim()
        .regex(/^\+?[\d\s\-()]{10,20}$/, "Teléfono inválido (usa 10 dígitos)"),
});

export type WhatsAppTestInput = z.infer<typeof whatsappTestSchema>;

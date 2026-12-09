import { z } from 'zod';
import { AttendanceStatus } from '@prisma/client';
import { positiveIdSchema } from './json.schema';

export const attendanceSchema = z.object({
    id: z.number().int().optional(),
    guestId: z.number().int(),
    invitationId: z.number().int(),
    status: z.nativeEnum(AttendanceStatus),
    maxAttendees: z.number().int(),
    attendeeCount: z.number().int(),
    respondedAt: z.date().optional(),
    attendanceDeadLine: z.date().optional(),
});

const PHONE_REGEX = /^\+?[\d\s\-()]{10,20}$/;
const emailSchema = z.string().email();

// Un invitado capturado a mano, desde Excel o desde una lista pegada.
export const guestRowSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, 'El nombre es requerido')
            .max(100, 'El nombre debe tener máximo 100 caracteres'),
        phone: z
            .string()
            .trim()
            .refine((value) => value === '' || PHONE_REGEX.test(value), 'Teléfono inválido (usa 10 dígitos)'),
        email: z
            .string()
            .trim()
            .toLowerCase()
            .refine((value) => value === '' || emailSchema.safeParse(value).success, 'Correo inválido'),
        maxAttendees: z
            .number({ invalid_type_error: 'Los lugares deben ser un número' })
            .int('Los lugares deben ser un número entero')
            .min(1, 'Mínimo 1 lugar')
            .max(50, 'Máximo 50 lugares'),
    })
    .refine((row) => row.phone !== '' || row.email !== '', {
        message: 'Agrega un teléfono o un correo',
        path: ['phone'],
    });

export const importGuestsSchema = z.object({
    invitationId: positiveIdSchema,
    guests: z
        .array(guestRowSchema)
        .min(1, 'No hay invitados para importar')
        .max(500, 'Máximo 500 invitados por importación'),
});

export const attendanceTokenSchema = z.string().uuid('El enlace de invitación no es válido');

// Respuesta pública del invitado (RSVP) desde su enlace personal.
export const rsvpSchema = z
    .object({
        token: attendanceTokenSchema,
        status: z.enum([AttendanceStatus.CONFIRMED, AttendanceStatus.DECLINED], {
            errorMap: () => ({ message: 'Respuesta inválida' }),
        }),
        attendeeCount: z.number().int("Número de asistentes inválido").min(0, "Número de asistentes inválido").max(50, "Máximo 50 asistentes"),
    })
    .refine((data) => data.status === AttendanceStatus.DECLINED || data.attendeeCount >= 1, {
        message: 'Indica cuántas personas asistirán',
        path: ['attendeeCount'],
    });

export type AttendanceSchema = z.infer<typeof attendanceSchema>;
export type RsvpInput = z.infer<typeof rsvpSchema>;
export type GuestRow = z.infer<typeof guestRowSchema>;
export type ImportGuestsInput = z.infer<typeof importGuestsSchema>;

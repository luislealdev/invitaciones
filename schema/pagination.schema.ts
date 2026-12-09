import { z } from "zod";
import { AssetType, AttendanceStatus, EventType, InvitationStatus, Role } from "@prisma/client";

export const paginationSchema = z.object({
    page: z.number().int().min(1).default(1),
    take: z.number().int().min(1).max(200).default(10),
    search: z.string().trim().optional(),
    startDate: z.string().trim().optional(),
    endDate: z.string().trim().optional(),
    categoryId: z.number().int().positive().optional(),
    isActive: z.boolean().optional(),
    role: z.nativeEnum(Role).optional(),
    eventType: z.nativeEnum(EventType).optional(),
    status: z.nativeEnum(InvitationStatus).optional(),
    invitationId: z.number().int().positive().optional(),
    templateId: z.number().int().positive().optional(),
    userId: z.number().int().positive().optional(),
    guestId: z.number().int().positive().optional(),
    attendanceId: z.number().int().positive().optional(),
    attendanceStatus: z.nativeEnum(AttendanceStatus).optional(),
    assetType: z.nativeEnum(AssetType).optional(),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

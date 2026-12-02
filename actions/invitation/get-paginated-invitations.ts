"use server";

import { InvitationStatus, Prisma, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { PaginationProps } from "@/interfaces";
import { paginationSchema } from "@/schema/pagination.schema";
import { buildDateRangeFilter } from "@/utils/format-date";

export const getPaginatedInvitations = async (params?: PaginationProps) => {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return {
            data: [],
            total: 0,
            totalPages: 0,
            ok: false,
            message: "No autorizado",
        };
    }

    const parsedParams = paginationSchema.safeParse(params ?? {});
    if (!parsedParams.success) {
        return {
            data: [],
            total: 0,
            totalPages: 0,
            ok: false,
            message: parsedParams.error.issues[0]?.message || "Parámetros de paginación inválidos",
        };
    }

    const isAdmin = session.user.role === Role.ADMIN;

    try {
        const {
            page,
            take,
            search,
            startDate,
            endDate,
            eventType,
            status,
            templateId,
            userId,
        } = parsedParams.data;

        const skip = (page - 1) * take;
        const normalizedSearch = search?.trim() || "";
        const createdAtFilter = buildDateRangeFilter(startDate, endDate);

        const where: Prisma.InvitationWhereInput = {
            ...(isAdmin ? (userId ? { userId } : {}) : { userId: sessionUserId }),
            ...(status ? { status } : { status: { not: InvitationStatus.ARCHIVED } }),
            ...(eventType && { eventType }),
            ...(templateId && { templateId }),
            ...(normalizedSearch && {
                OR: [
                    { name: { contains: normalizedSearch, mode: "insensitive" } },
                    { slug: { contains: normalizedSearch, mode: "insensitive" } },
                ],
            }),
            ...(createdAtFilter && { createdAt: createdAtFilter }),
        };

        const [data, total] = await Promise.all([
            prisma.invitation.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: "desc" },
                include: {
                    template: true,
                    blocks: {
                        orderBy: { position: "asc" },
                    },
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true,
                            role: true,
                        },
                    },
                    _count: {
                        select: {
                            messages: {
                                where: { isActive: true },
                            },
                            attendances: true,
                        },
                    },
                },
            }),
            prisma.invitation.count({ where }),
        ]);

        return {
            data,
            total,
            totalPages: Math.ceil(total / take),
            ok: true,
            message: "Invitaciones obtenidas exitosamente",
        };
    } catch (error: unknown) {
        console.error("[GET_PAGINATED_INVITATIONS_ERROR]:", error);
        return {
            data: [],
            total: 0,
            totalPages: 0,
            ok: false,
            message: "Error al obtener invitaciones",
        };
    }
};

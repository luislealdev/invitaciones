"use server";

import { Prisma, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { PaginationProps } from "@/interfaces";
import { paginationSchema } from "@/schema/pagination.schema";
import { buildDateRangeFilter } from "@/utils/format-date";

export const getPaginatedTemplates = async (params?: PaginationProps) => {
    const session = await auth();

    if (!session?.user) {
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
        const { page, take, search, startDate, endDate, eventType, isActive } = parsedParams.data;
        const skip = (page - 1) * take;
        const normalizedSearch = search?.trim() || "";
        const createdAtFilter = buildDateRangeFilter(startDate, endDate);

        const where: Prisma.TemplateWhereInput = {
            ...(normalizedSearch && {
                OR: [
                    { name: { contains: normalizedSearch, mode: "insensitive" } },
                    { slug: { contains: normalizedSearch, mode: "insensitive" } },
                    { description: { contains: normalizedSearch, mode: "insensitive" } },
                ],
            }),
            ...(eventType && { eventType }),
            ...(isAdmin
                ? isActive !== undefined
                    ? { isActive }
                    : {}
                : { isActive: true }),
            ...(createdAtFilter && { createdAt: createdAtFilter }),
        };

        const [data, total] = await Promise.all([
            prisma.template.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: "desc" },
                include: {
                    blocks: {
                        orderBy: { position: "asc" },
                    },
                    _count: {
                        select: {
                            invitations: true,
                            savedBy: true,
                        },
                    },
                },
            }),
            prisma.template.count({ where }),
        ]);

        return {
            data,
            total,
            totalPages: Math.ceil(total / take),
            ok: true,
            message: "Plantillas obtenidas exitosamente",
        };
    } catch (error: unknown) {
        console.error("[GET_PAGINATED_TEMPLATES_ERROR]:", error);
        return {
            data: [],
            total: 0,
            totalPages: 0,
            ok: false,
            message: "Error al obtener plantillas",
        };
    }
};

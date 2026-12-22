"use server";

import { Prisma, Role } from "@prisma/client";
import { z } from "zod";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { PaginationProps } from "@/interfaces";
import { paginationSchema } from "@/schema/pagination.schema";
import { buildDateRangeFilter } from "@/utils/format-date";

export const getPaginatedUsers = async (params?: PaginationProps) => {
    const emptyResult = { data: [], total: 0, totalPages: 0 };

    const session = await auth();
    if (!session?.user || session.user.role !== Role.ADMIN) {
        return {
            ...emptyResult,
            ok: false,
            message: "No autorizado",
        };
    }

    const parsedParams = paginationSchema.safeParse(params ?? {});
    if (!parsedParams.success) {
        return {
            ...emptyResult,
            ok: false,
            message: parsedParams.error.issues[0]?.message || "Parámetros de paginación inválidos",
        };
    }

    try {
        const { page, take, search, startDate, endDate, isActive, role } = parsedParams.data;
        const skip = (page - 1) * take;
        const normalizedSearch = search?.trim() || "";
        const createdAtFilter = buildDateRangeFilter(startDate, endDate);
        const parsedRole = role ? z.nativeEnum(Role).safeParse(role) : null;

        const where: Prisma.UserWhereInput = {
            ...(normalizedSearch && {
                OR: [
                    { name: { contains: normalizedSearch, mode: "insensitive" } },
                    { email: { contains: normalizedSearch, mode: "insensitive" } },
                    { phone: { contains: normalizedSearch, mode: "insensitive" } },
                ],
            }),
            ...(createdAtFilter && { createdAt: createdAtFilter }),
            ...(isActive !== undefined && { isActive }),
            ...(parsedRole?.success && { role: parsedRole.data }),
        };

        const [data, total] = await Promise.all([
            prisma.user.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    gender: true,
                    role: true,
                    isActive: true,
                    createdAt: true,
                    updatedAt: true,
                    _count: {
                        select: {
                            invitations: true,
                            messages: true,
                            attendance: true,
                        },
                    },
                },
            }),
            prisma.user.count({ where }),
        ]);

        return {
            data,
            total,
            totalPages: Math.ceil(total / take),
            ok: true,
            message: "Usuarios obtenidos exitosamente",
        };
    } catch (error: unknown) {
        console.error("[GET_PAGINATED_USERS_ERROR]:", error);
        return {
            ...emptyResult,
            ok: false,
            message: "Error al obtener usuarios",
        };
    }
};

"use server";

import prisma from "@/lib/prisma";
import { Prisma, Role } from "@prisma/client";
import { PaginationProps } from "@/interfaces";
import { auth } from "@/auth.config";

export const getPaginatedUsers = async (params: PaginationProps) => {
    const session = await auth();

    if (!session?.user) {
        return {
            data: [],
            total: 0,
            totalPages: 0,
            ok: false,
            message: 'No autorizado'
        };
    }

    const sessionId = Number(session.user.id);
    const isAdmin = session.user.role === "ADMIN";

    try {
        const page = params.page || 1;
        const take = params.take || 10;
        const skip = (page - 1) * take;
        const normalizedSearch = params.search?.trim() || '';

        const where: Prisma.UserWhereInput = {
            ...(normalizedSearch && {
                OR: [
                    { name: { contains: normalizedSearch, mode: 'insensitive' } },
                    { email: { contains: normalizedSearch, mode: 'insensitive' } },
                    { phone: { contains: normalizedSearch, mode: 'insensitive' } },
                ],
            }),
            ...(params.startDate && params.endDate && {
                createdAt: {
                    gte: new Date(params.startDate),
                    lte: new Date(params.endDate),
                },
            }),
            ...(params.categoryId && { categoryId: params.categoryId }),
            ...(params.isActive !== undefined && { isActive: params.isActive }),
            ...(params.role && { role: params.role as Role }),
        };
        const [data, total] = await Promise.all([
            prisma.user.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: 'desc' },
                omit: {
                    password: true,
                },
                include: {
                    attendance: true,
                    savedTemplates: true,
                    messages: true,
                    invitations: true,
                }
            }),
            prisma.user.count({ where }),
        ]);

        return {
            data,
            total,
            totalPages: Math.ceil(total / take),
            ok: true,
        };
    } catch (error) {
        console.error("Error fetching paginated users:", error);
        return {
            data: [],
            total: 0,
            totalPages: 0,
            ok: false,
            message: 'Error al obtener usuarios'
        };
    }
};
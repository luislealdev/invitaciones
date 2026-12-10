"use server";

import { Prisma, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { PaginationProps } from "@/interfaces/pagination.interface";
import { paginationSchema } from "@/schema/pagination.schema";

// Biblioteca del usuario en sesión (cada quien ve solo sus archivos).
export async function getPaginatedAssets(params?: Partial<PaginationProps>) {
    const emptyResult = { data: [], total: 0, totalPages: 0, currentPage: 1 };

    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAllowedRole =
        session?.user?.role === Role.ADMIN || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado", ...emptyResult };
    }

    const parsedParams = paginationSchema.safeParse({ ...(params ?? {}), take: params?.take ?? 12 });
    if (!parsedParams.success) {
        return {
            ok: false,
            message: parsedParams.error.issues[0]?.message || "Parámetros de paginación inválidos",
            ...emptyResult,
        };
    }

    try {
        const { page, take, assetType } = parsedParams.data;
        const where: Prisma.AssetWhereInput = {
            userId: sessionUserId,
            isActive: true,
            ...(assetType && { type: assetType }),
        };

        const [data, total] = await Promise.all([
            prisma.asset.findMany({
                where,
                take,
                skip: (page - 1) * take,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            }),
            prisma.asset.count({ where }),
        ]);

        return {
            ok: true,
            message: "Archivos obtenidos exitosamente",
            data,
            total,
            totalPages: Math.ceil(total / take),
            currentPage: page,
        };
    } catch (error: unknown) {
        console.error("[GET_PAGINATED_ASSETS_ERROR]:", error);
        return { ok: false, message: "Error al obtener tus archivos", ...emptyResult };
    }
}

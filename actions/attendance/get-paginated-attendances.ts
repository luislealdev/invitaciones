"use server";

import { InvitationStatus, Prisma, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { PaginationProps } from "@/interfaces/pagination.interface";
import { paginationSchema } from "@/schema/pagination.schema";

export async function getPaginatedAttendances(params?: Partial<PaginationProps>) {
    const emptyResult = { data: [], total: 0, totalPages: 0, currentPage: 1 };

    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAdmin = session?.user?.role === Role.ADMIN;
    const isAllowedRole = isAdmin || session?.user?.role === Role.USER;

    if (!session?.user || !isAllowedRole || !Number.isInteger(sessionUserId) || sessionUserId <= 0) {
        return { ok: false, message: "No autorizado", ...emptyResult };
    }

    const parsedParams = paginationSchema.safeParse({
        ...(params ?? {}),
        take: params?.take ?? 20,
    });

    if (!parsedParams.success || !parsedParams.data.invitationId) {
        return {
            ok: false,
            message: parsedParams.error?.issues[0]?.message || "Parámetros de paginación inválidos",
            ...emptyResult,
        };
    }

    try {
        const { page, take, search, invitationId, attendanceStatus } = parsedParams.data;

        const invitation = await prisma.invitation.findUnique({
            where: { id: invitationId },
            select: { userId: true, status: true },
        });

        if (!invitation || invitation.status === InvitationStatus.ARCHIVED) {
            return { ok: false, message: "La invitación no existe o está archivada", ...emptyResult };
        }

        if (!isAdmin && invitation.userId !== sessionUserId) {
            return {
                ok: false,
                message: "No tienes permisos para ver los invitados de esta invitación",
                ...emptyResult,
            };
        }

        const normalizedSearch = search?.trim() || "";
        const where: Prisma.AttendanceWhereInput = {
            invitationId,
            ...(attendanceStatus && { status: attendanceStatus }),
            ...(normalizedSearch && {
                guest: {
                    OR: [
                        { name: { contains: normalizedSearch, mode: "insensitive" } },
                        { email: { contains: normalizedSearch, mode: "insensitive" } },
                        { phone: { contains: normalizedSearch } },
                    ],
                },
            }),
        };

        const [data, total] = await Promise.all([
            prisma.attendance.findMany({
                where,
                take,
                skip: (page - 1) * take,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                include: {
                    guest: {
                        select: { id: true, name: true, email: true, phone: true },
                    },
                    deliveries: {
                        orderBy: { createdAt: "desc" },
                        take: 1,
                    },
                },
            }),
            prisma.attendance.count({ where }),
        ]);

        return {
            ok: true,
            message: "Invitados obtenidos exitosamente",
            data,
            total,
            totalPages: Math.ceil(total / take),
            currentPage: page,
        };
    } catch (error: unknown) {
        console.error("[GET_PAGINATED_ATTENDANCES_ERROR]:", error);
        return { ok: false, message: "Error al obtener los invitados", ...emptyResult };
    }
}

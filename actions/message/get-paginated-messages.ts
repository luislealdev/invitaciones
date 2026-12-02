"use server";

import { InvitationStatus, Prisma, Role } from "@prisma/client";

import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import { PaginationProps } from "@/interfaces/pagination.interface";
import { paginationSchema } from "@/schema/pagination.schema";
import { buildDateRangeFilter } from "@/utils/format-date";

export async function getPaginatedMessages(params?: Partial<PaginationProps>) {
    const session = await auth();
    const sessionUserId = Number(session?.user?.id);
    const isAdmin = session?.user?.role === Role.ADMIN;

    if (!session?.user || (!isAdmin && (!Number.isInteger(sessionUserId) || sessionUserId <= 0))) {
        return {
            ok: false,
            message: "No autorizado",
            data: [],
            total: 0,
            totalPages: 0,
            currentPage: 1,
        };
    }

    const parsedParams = paginationSchema.safeParse({
        ...(params ?? {}),
        take: params?.take ?? 50,
    });

    if (!parsedParams.success) {
        return {
            ok: false,
            message: parsedParams.error.issues[0]?.message || "Parámetros de paginación inválidos",
            data: [],
            total: 0,
            totalPages: 0,
            currentPage: 1,
        };
    }

    try {
        const {
            page,
            take,
            search,
            startDate,
            endDate,
            isActive,
            invitationId,
            guestId,
            attendanceId,
        } = parsedParams.data;

        if (invitationId) {
            const targetInvitation = await prisma.invitation.findUnique({
                where: { id: invitationId },
                select: { id: true, userId: true, status: true },
            });

            if (!targetInvitation || targetInvitation.status === InvitationStatus.ARCHIVED) {
                return {
                    ok: false,
                    message: "La invitación especificada no existe o está archivada",
                    data: [],
                    total: 0,
                    totalPages: 0,
                    currentPage: 1,
                };
            }

            if (!isAdmin && targetInvitation.userId !== sessionUserId) {
                return {
                    ok: false,
                    message: "No tienes permisos para ver los mensajes de esta invitación",
                    data: [],
                    total: 0,
                    totalPages: 0,
                    currentPage: 1,
                };
            }
        }

        const skip = (page - 1) * take;
        const normalizedSearch = search?.trim() || "";
        const createdAtFilter = buildDateRangeFilter(startDate, endDate);

        const where: Prisma.MessageWhereInput = {
            isActive: isAdmin && isActive !== undefined ? isActive : true,
            ...(invitationId
                ? { invitationId }
                : {
                      invitation: {
                          userId: sessionUserId,
                      },
                  }),
            ...(guestId && { guestId }),
            ...(attendanceId && { attendanceId }),
            ...(normalizedSearch && {
                OR: [
                    { name: { contains: normalizedSearch, mode: "insensitive" } },
                    { content: { contains: normalizedSearch, mode: "insensitive" } },
                ],
            }),
            ...(createdAtFilter && { createdAt: createdAtFilter }),
        };

        const [data, total] = await Promise.all([
            prisma.message.findMany({
                where,
                take,
                skip,
                orderBy: { createdAt: "desc" },
                include: {
                    invitation: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            userId: true,
                        },
                    },
                    guest: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true,
                        },
                    },
                    attendance: true,
                },
            }),
            prisma.message.count({ where }),
        ]);

        return {
            ok: true,
            message: "Mensajes obtenidos exitosamente",
            data,
            total,
            totalPages: Math.ceil(total / take),
            currentPage: page,
        };
    } catch (error: unknown) {
        console.error("[GET_PAGINATED_MESSAGES_ERROR]:", error);
        return {
            ok: false,
            message: "Error al obtener los mensajes",
            data: [],
            total: 0,
            totalPages: 0,
            currentPage: 1,
        };
    }
}

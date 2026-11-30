import { User } from "@prisma/client";
import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";

export const deleteUser = async (id: number) => {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
        return (
            {
                ok: false,
                message: "No tienes permisos para eliminar usuarios",
            }
        )
    }

    try {
        await prisma.user.update({
            where: { id },
            data: { isActive: false },
        });

        return {
            ok: true,
            message: "Usuario eliminado exitosamente",
        };
    } catch (error) {
        return {
            ok: false,
            message: "Error al eliminar usuario",
        };
    }
};
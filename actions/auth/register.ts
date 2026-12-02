"use server";

import bcryptjs from "bcryptjs";
import { Role } from "@prisma/client";
import { AuthError } from "next-auth";

import prisma from "@/lib/prisma";
import { signIn } from "@/auth.config";
import { cleanPhoneNumber } from "@/utils/whatsapp";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RegisterUserInput {
    name: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword?: string;
}

export async function registerUser(input: RegisterUserInput) {
    try {
        const cleanName = input.name?.trim() || "";
        const cleanEmail = input.email?.trim().toLowerCase() || "";
        const rawPassword = input.password || "";
        const cleanPhone = input.phone ? cleanPhoneNumber(input.phone) : null;

        if (cleanName.length < 2 || cleanName.length > 100) {
            return {
                ok: false,
                message: "El nombre debe tener entre 2 y 100 caracteres.",
            };
        }

        if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
            return {
                ok: false,
                message: "Ingresa un correo electrónico válido.",
            };
        }

        if (rawPassword.length < 6) {
            return {
                ok: false,
                message: "La contraseña debe tener al menos 6 caracteres.",
            };
        }

        if (input.confirmPassword !== undefined && input.confirmPassword !== rawPassword) {
            return {
                ok: false,
                message: "Las contraseñas no coinciden.",
            };
        }

        const existingByEmail = await prisma.user.findFirst({
            where: { email: cleanEmail },
            select: { id: true },
        });

        if (existingByEmail) {
            return {
                ok: false,
                message: "Ya existe una cuenta registrada con este correo electrónico.",
            };
        }

        if (cleanPhone) {
            const existingByPhone = await prisma.user.findFirst({
                where: { phone: cleanPhone },
                select: { id: true },
            });

            if (existingByPhone) {
                return {
                    ok: false,
                    message: "Ya existe una cuenta registrada con este número de teléfono.",
                };
            }
        }

        const hashedPassword = await bcryptjs.hash(rawPassword, 10);

        await prisma.user.create({
            data: {
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                password: hashedPassword,
                role: Role.USER,
                isActive: true,
            },
        });

        const signInResult = await signIn("credentials", {
            email: cleanEmail,
            password: rawPassword,
            redirect: false,
        });

        if (signInResult?.error) {
            return {
                ok: true,
                requiresManualLogin: true,
                message: "Cuenta creada exitosamente. Ya puedes iniciar sesión.",
            };
        }

        return {
            ok: true,
            requiresManualLogin: false,
            message: "Cuenta creada exitosamente.",
        };
    } catch (error: unknown) {
        if (error instanceof AuthError) {
            return {
                ok: true,
                requiresManualLogin: true,
                message: "Cuenta creada exitosamente. Ya puedes iniciar sesión.",
            };
        }

        console.error("[REGISTER_USER_ERROR]:", error);
        return {
            ok: false,
            message: "Ocurrió un error al crear la cuenta. Intenta nuevamente.",
        };
    }
}

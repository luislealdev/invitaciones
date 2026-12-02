"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth.config";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function login(email: string, password: string) {
    try {
        const normalizedEmail = email?.trim().toLowerCase() || "";
        const rawPassword = password || "";

        if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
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

        const result = await signIn("credentials", {
            email: normalizedEmail,
            password: rawPassword,
            redirect: false,
        });

        if (result?.error) {
            return {
                ok: false,
                message: "Correo o contraseña incorrectos.",
            };
        }

        return {
            ok: true,
            message: "Inicio de sesión exitoso.",
        };
    } catch (error: unknown) {
        if (error instanceof AuthError) {
            if (error.type === "CredentialsSignin") {
                return {
                    ok: false,
                    message: "Correo o contraseña incorrectos.",
                };
            }
            return {
                ok: false,
                message: "No se pudo iniciar sesión. Verifica tus credenciales.",
            };
        }

        console.error("[LOGIN_ERROR]:", error);
        return {
            ok: false,
            message: "Ocurrió un error al iniciar sesión. Intenta nuevamente.",
        };
    }
}

import NextAuth from "next-auth";
import { z } from "zod";
import bcryptjs from 'bcryptjs';
import Credentials from 'next-auth/providers/credentials';
import prisma from "@/lib/prisma";

export const { handlers, signIn, signOut, auth } = NextAuth({
    trustHost: true,
    pages: {
        signIn: '/auth',
    },
    callbacks: {
        authorized({ }) {
            return true;
        },

        jwt({ token, user }) {
            if (user) {
                // Solo lo que la app lee de la sesión; Auth.js maneja el id como texto.
                token.data = {
                    id: Number(user.id),
                    name: user.name,
                    email: user.email ?? "",
                    role: user.role,
                };
            }

            return token;
        },

        session({ session, token }) {
            return token.data ? { ...session, user: token.data } : session;
        },
    },
    providers: [
        Credentials({
            id: "credentials",
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                try {
                    if (!credentials?.email || !credentials?.password) {
                        console.error("Missing credentials");
                        return null;
                    }

                    const parsedCredentials = z
                        .object({
                            email: z.string().email(),
                            password: z.string().min(6)
                        })
                        .safeParse(credentials);

                    if (!parsedCredentials.success) {
                        console.error("Invalid credentials format");
                        return null;
                    }

                    const { email, password } = parsedCredentials.data;

                    // Buscar el usuario por correo
                    const user = await prisma.user.findFirst({
                        where: { email: email.toLowerCase() }
                    });

                    if (!user || !user.password || !user.isActive) {
                        console.error("User not found or inactive");
                        return null;
                    }

                    // Comparar las contraseñas
                    const isValidPassword = bcryptjs.compareSync(password, user.password);
                    if (!isValidPassword) {
                        console.error("Invalid password");
                        return null;
                    }

                    // Regresar solo los datos de sesión, nunca el password
                    return {
                        id: String(user.id),
                        name: user.name,
                        email: user.email,
                        role: user.role,
                    };
                } catch (error) {
                    console.error("Error en authorize:", error);
                    return null;
                }
            },
        }),
    ],
});
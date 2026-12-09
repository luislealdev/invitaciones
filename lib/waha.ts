import { WhatsAppSessionStatus } from "@prisma/client";
import { z } from "zod";

import prisma from "@/lib/prisma";

// Cliente mínimo de la API de WAHA (solo servidor: usa la API key).
const strip = (value?: string) => value?.replace(/^["']|["']$/g, "").trim() || "";

export const getWahaBaseUrl = () => strip(process.env.WAHA_BASE_URL).replace(/\/+$/, "");

export const wahaFetch = (path: string, init: RequestInit = {}, timeoutMs = 8000) => {
    const apiKey = strip(process.env.WAHA_API_KEY);
    return fetch(`${getWahaBaseUrl()}${path}`, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(apiKey && { "X-Api-Key": apiKey }),
            ...init.headers,
        },
    });
};

export const getUserWhatsAppSessionName = (userId: number) =>
    `${strip(process.env.WAHA_SESSION_PREFIX) || "invitta_user"}_${userId}`;

const wahaSessionSchema = z.object({
    status: z.nativeEnum(WhatsAppSessionStatus).catch(WhatsAppSessionStatus.STOPPED),
    me: z.object({ id: z.string() }).nullish(),
});

// Estado real de la sesión en WAHA; null si WAHA no responde o la sesión no existe.
export const fetchWahaSession = async (sessionName: string) => {
    try {
        const response = await wahaFetch(`/api/sessions/${sessionName}`, {}, 4000);
        if (!response.ok) return null;

        const parsed = wahaSessionSchema.safeParse(await response.json());
        if (!parsed.success) return null;

        return {
            status: parsed.data.status,
            phoneNumber: parsed.data.me?.id.replace(/@.*$/, "") ?? null,
        };
    } catch {
        return null;
    }
};

// Nombre de la sesión del usuario solo si WAHA confirma que está conectada (WORKING).
export const resolveWorkingSession = async (userId: number) => {
    const dbSession = await prisma.whatsAppSession.findUnique({
        where: { userId },
        select: { sessionName: true },
    });
    if (!dbSession) return null;

    const live = await fetchWahaSession(dbSession.sessionName);
    return live?.status === WhatsAppSessionStatus.WORKING ? dbSession.sessionName : null;
};

// QR como data URL (image/png) para mostrarlo directo en un <img>.
export const fetchWahaQr = async (sessionName: string) => {
    try {
        const response = await wahaFetch(
            `/api/${sessionName}/auth/qr?format=image`,
            { headers: { Accept: "image/png" } },
            6000
        );
        if (!response.ok || !response.headers.get("content-type")?.includes("image")) {
            return null;
        }
        const base64 = Buffer.from(await response.arrayBuffer()).toString("base64");
        return `data:image/png;base64,${base64}`;
    } catch {
        return null;
    }
};

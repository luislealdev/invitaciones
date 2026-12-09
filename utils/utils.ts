import slugify from "slugify";

// La invitación pública vive en /[slug]; estos slugs chocarían con rutas de primer nivel de la app.
export const RESERVED_SLUGS = new Set(["api", "auth", "editor", "invitations", "messages", "templates", "whatsapp"]);

export const getAppUrl = () => (process.env.NEXT_PUBLIC_APP_URL || "https://invitta.link").replace(/\/+$/, "");

// Enlace personal del invitado: abre la invitación con su RSVP.
export const buildGuestInvitationLink = (slug: string, token: string) => `${getAppUrl()}/${slug}?g=${token}`;

export function generateSlug(text: string) {
    return slugify(text, {
        lower: true, // Convertir a minúsculas
        strict: true, // Eliminar caracteres especiales
        locale: "es", // Respetar reglas del español
        remove: /[*+~.()'"!:@]/g, // Eliminar caracteres adicionales
    });
}
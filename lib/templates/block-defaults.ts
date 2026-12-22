import { BlockType, Prisma } from "@prisma/client";
import { ITemplateTheme } from "@/interfaces";

export interface BlockTypeMeta {
    label: string;
    description: string;
}

export const BLOCK_TYPE_META: Record<BlockType, BlockTypeMeta> = {
    HERO: {
        label: "Portada (Hero)",
        description: "Título principal, foto destacada, fecha y botones de acción.",
    },
    COUNTDOWN: {
        label: "Cuenta regresiva",
        description: "Contador en vivo de días, horas, minutos y segundos.",
    },
    ITINERARY: {
        label: "Itinerario",
        description: "Línea de tiempo con horarios y momentos clave del evento.",
    },
    DRESS_CODE: {
        label: "Vestimenta",
        description: "Indicaciones de código de vestimenta para tus invitados.",
    },
    TEXT: {
        label: "Nota / Texto",
        description: "Tarjeta informativa breve (bebidas, avisos, recomendaciones).",
    },
    GALLERY: {
        label: "Galería de fotos",
        description: "Cuadrícula estilo polaroid con fotos y pies de imagen.",
    },
    GIFTS: {
        label: "Regalos",
        description: "Aviso o sugerencia de mesa de regalos y datos opcionales.",
    },
    LOCATION: {
        label: "Ubicación y mapa",
        description: "Dirección, pin visual y enlaces directos a Google Maps y Waze.",
    },
    ATTENDANCE: {
        label: "Confirmación (RSVP)",
        description: "Llamado final para que los invitados confirmen asistencia.",
    },
    FOOTER: {
        label: "Pie de página",
        description: "Mensaje de cierre al final de la invitación.",
    },
};

export const ORDERED_BLOCK_TYPES: BlockType[] = [
    BlockType.HERO,
    BlockType.COUNTDOWN,
    BlockType.ITINERARY,
    BlockType.DRESS_CODE,
    BlockType.TEXT,
    BlockType.GALLERY,
    BlockType.GIFTS,
    BlockType.LOCATION,
    BlockType.ATTENDANCE,
    BlockType.FOOTER,
];

export const createDefaultBlockContent = (type: BlockType): Prisma.InputJsonObject => {
    switch (type) {
        case BlockType.HERO:
            return {
                badge: "EDICIÓN ESPECIAL",
                edition: "2026",
                title: "Mi Gran Celebración",
                subtitle: "Desliza para ver todos los detalles",
                dateLabel: "24 de Octubre",
                timeLabel: "Sábado • 18:00 hrs",
                heroImageUrl: "/placeholder.jpg",
                overlayImageUrl: "",
                primaryCtaLabel: "Confirmar Asistencia",
                secondaryCtaLabel: "Ver Ubicación",
                showDecorations: true,
            };
        case BlockType.COUNTDOWN:
            return {
                label: "Faltan solo...",
                targetDate: "2026-10-24T18:00:00",
            };
        case BlockType.ITINERARY:
            return {
                eyebrow: "Itinerario",
                title: "Programa del Evento",
                items: [
                    {
                        time: "18:00 HRS",
                        title: "Recepción y bienvenida",
                        description: "Recibimiento de invitados y bebidas de bienvenida.",
                        highlight: false,
                        iconType: "toast",
                    },
                    {
                        time: "20:00 HRS",
                        title: "Momento principal",
                        description: "Música en vivo, cena y celebración.",
                        badge: "Destacado",
                        highlight: true,
                        iconType: "music",
                    },
                ],
            };
        case BlockType.DRESS_CODE:
            return {
                eyebrow: "Vestimenta",
                title: "Código de vestimenta",
                badge: "Formal / Cómodo",
                headline: "Viste como te sientas increíble",
                description: "Sugerimos tonos claros o atuendo semiformal.",
                quote: "Lo más importante es compartir este momento juntos.",
                emoji: "✨",
            };
        case BlockType.TEXT:
            return {
                eyebrow: "Detalle importante",
                title: "Información adicional",
                description: "Agrega aquí cualquier recomendación especial para tus invitados.",
                icon: "martini",
            };
        case BlockType.GALLERY:
            return {
                eyebrow: "Recuerdos",
                title: "Nuestra Galería",
                items: [
                    {
                        imageUrl: "/placeholder.jpg",
                        caption: "Un momento especial",
                        rotation: -2,
                    },
                    {
                        imageUrl: "/placeholder.jpg",
                        caption: "Listos para festejar",
                        rotation: 2,
                    },
                ],
            };
        case BlockType.GIFTS:
            return {
                eyebrow: "Mesa de regalos",
                title: "Tu presencia es el mejor regalo",
                description: "Si deseas tener un detalle adicional, agradecemos tu cariño.",
                emoji: "🎁",
                bankClabe: "",
            };
        case BlockType.LOCATION:
            return {
                eyebrow: "Lugar del evento",
                title: "Ubicación y acceso",
                address: "Dirección del salón o jardín",
                mapLabel: "Ver ubicación en mapa",
                mapsUrl: "https://maps.google.com",
                wazeUrl: "https://waze.com",
                note: "Contaremos con estacionamiento en la entrada.",
            };
        case BlockType.ATTENDANCE:
            return {
                emoji: "🎉",
                title: "¿Nos acompañas?",
                ctaLabel: "Confirmar mi Asistencia",
                eventSummary: "Sábado 24 de Octubre • 18:00 hrs",
            };
        case BlockType.FOOTER:
            return {
                text: "Creado con cariño en Invitta.Link",
            };
    }
};

export type ThemePresetKey = "citla" | "invitta" | "editorial" | "midnight";

export interface ThemePresetOption {
    key: ThemePresetKey;
    label: string;
    description: string;
    swatchClasses: [string, string, string];
    theme: ITemplateTheme;
}

export const THEME_PRESETS: ThemePresetOption[] = [
    {
        key: "citla",
        label: "Papel Vintage",
        description: "Textura artesanal cálida con acentos festivos.",
        swatchClasses: ["bg-[#f1ede4]", "bg-pink-500", "bg-neutral-900"],
        theme: {
            preset: "citla",
            backgroundColor: "#f1ede4",
            surfaceColor: "#ffffff",
            primaryColor: "#171717",
            accentColor: "#ec4899",
            textColor: "#262626",
            fontDisplay: "Maliatons-Regular",
            fontBody: "Outfit",
            paperTexture: true,
        },
    },
    {
        key: "invitta",
        label: "Invitta Fresh",
        description: "Paleta oficial de Invitta.Link con menta y turquesa.",
        swatchClasses: ["bg-brand-5", "bg-brand-2", "bg-primary"],
        theme: {
            preset: "invitta",
            backgroundColor: "#e8e7d2",
            surfaceColor: "#ffffff",
            primaryColor: "#102e2a",
            accentColor: "#02fcf3",
            textColor: "#102421",
            fontDisplay: "Playfair Display",
            fontBody: "Outfit",
            paperTexture: false,
        },
    },
    {
        key: "editorial",
        label: "Editorial Claro",
        description: "Minimalista, limpio y tipografía clásica de revista.",
        swatchClasses: ["bg-stone-100", "bg-stone-300", "bg-stone-900"],
        theme: {
            preset: "editorial",
            backgroundColor: "#fafaf9",
            surfaceColor: "#ffffff",
            primaryColor: "#1c1917",
            accentColor: "#78716c",
            textColor: "#1c1917",
            fontDisplay: "Playfair Display",
            fontBody: "Outfit",
            paperTexture: false,
        },
    },
    {
        key: "midnight",
        label: "Noche Elegante",
        description: "Fondo oscuro sofisticado con detalles luminosos.",
        swatchClasses: ["bg-neutral-950", "bg-neutral-800", "bg-brand-2"],
        theme: {
            preset: "midnight",
            backgroundColor: "#0a0a0a",
            surfaceColor: "#171717",
            primaryColor: "#a9e4cf",
            accentColor: "#02fcf3",
            textColor: "#f5f5f5",
            fontDisplay: "Fredoka",
            fontBody: "Outfit",
            paperTexture: false,
        },
    },
];

export const FONT_DISPLAY_OPTIONS: { value: string; label: string }[] = [
    { value: "Maliatons-Regular", label: "Maliatons (Script)" },
    { value: "Playfair Display", label: "Playfair Display (Editorial)" },
    { value: "Fredoka", label: "Fredoka (Moderna)" },
    { value: "Outfit", label: "Outfit (Geométrica)" },
];

export const TIMEZONE_OPTIONS: { value: string; label: string }[] = [
    { value: "America/Mexico_City", label: "Ciudad de México (Centro)" },
    { value: "America/Monterrey", label: "Monterrey" },
    { value: "America/Cancun", label: "Cancún (Quintana Roo)" },
    { value: "America/Tijuana", label: "Tijuana (Pacífico)" },
    { value: "America/Bogota", label: "Bogotá" },
    { value: "America/Lima", label: "Lima" },
    { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires" },
    { value: "Europe/Madrid", label: "Madrid" },
    { value: "America/New_York", label: "Nueva York (Este)" },
];

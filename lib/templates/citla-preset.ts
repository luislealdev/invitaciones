import { BlockType, EventType, Prisma } from "@prisma/client";

export const CITLA_TEMPLATE_SLUG = "cumpleanos-citla-23";

export interface LocalAssetItem {
    label: string;
    url: string;
}

export const LOCAL_IMAGE_ASSETS: LocalAssetItem[] = [
    { label: "Foto principal Citla", url: "/img/citla.PNG" },
    { label: "Letrero globos Birthday", url: "/img/birthday.png" },
    { label: "Banderillas superiores", url: "/img/up.png" },
    { label: "Norteño / Recuerdo", url: "/img/norte-bbs.jpeg" },
    { label: "Estrella 1", url: "/img/star-1.png" },
    { label: "Estrella 2", url: "/img/star2.png" },
    { label: "Estrella 3", url: "/img/star3.png" },
    { label: "Estrella 4", url: "/img/star4.png" },
];

export const LOCAL_AUDIO_ASSETS: LocalAssetItem[] = [
    { label: "Beso (Audio ambiente)", url: "/songs/beso.mp3" },
];

export interface PresetBlockDefinition {
    type: BlockType;
    variant: string;
    position: number;
    content: Prisma.InputJsonObject;
    styles: Prisma.InputJsonObject;
    isVisible: boolean;
}

export interface TemplatePresetDefinition {
    name: string;
    slug: string;
    description: string;
    previewUrl: string;
    eventType: EventType;
    theme: Prisma.InputJsonObject;
    blocks: PresetBlockDefinition[];
}

export const CITLA_TEMPLATE_PRESET: TemplatePresetDefinition = {
    name: "Cumpleaños Citla • Edición Papel",
    slug: CITLA_TEMPLATE_SLUG,
    description:
        "Plantilla estética estilo papel arrugado con globos plateados, itinerario en vivo, polaroids con washi tape, ubicación y confirmación RSVP.",
    previewUrl: "/img/citla.PNG",
    eventType: EventType.BIRTHDAY,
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
    blocks: [
        {
            type: BlockType.HERO,
            variant: "citla-paper",
            position: 0,
            isVisible: true,
            styles: {},
            content: {
                badge: "CITLA • B-DAY EDITION",
                edition: "VOL. 23",
                title: "24 de Octubre",
                subtitle: "Desliza para ver la experiencia",
                dateLabel: "24 de Octubre",
                timeLabel: "Sábado • 17:00 hrs (5:00 PM)",
                heroImageUrl: "/img/citla.PNG",
                overlayImageUrl: "/img/birthday.png",
                primaryCtaLabel: "Confirmar Asistencia",
                secondaryCtaLabel: "Ver Ubicación",
                showDecorations: true,
            },
        },
        {
            type: BlockType.COUNTDOWN,
            variant: "citla-cards",
            position: 1,
            isVisible: true,
            styles: {},
            content: {
                label: "Cuenta Regresiva para la Fiesta",
                targetDate: "2026-10-24T17:00:00",
            },
        },
        {
            type: BlockType.ITINERARY,
            variant: "citla-timeline",
            position: 2,
            isVisible: true,
            styles: {},
            content: {
                eyebrow: "Itinerario de la Noche",
                title: "El Plan de la Fiesta",
                items: [
                    {
                        time: "17:00 HRS (5:00 PM)",
                        title: "Llegada & Bienvenida",
                        description:
                            "Empieza el festejo, asignación de lugares, botana y los primeros brindis con Citla.",
                        highlight: false,
                        iconType: "toast",
                    },
                    {
                        time: "19:00 HRS (7:00 PM) • EN VIVO",
                        title: "Grupo Norteño en Vivo",
                        description:
                            "Entra el grupo norteño en vivo para cantar y bailar a todo pulmón.",
                        badge: "🪗 Norteño",
                        highlight: true,
                        iconType: "music",
                    },
                    {
                        time: "21:00 HRS (9:00 PM)",
                        title: "El Pastel & Mañanitas",
                        description:
                            "Momento de cantar las mañanitas, apagar las velitas de los 23 con Citla y comer pastel.",
                        highlight: false,
                        iconType: "cake",
                    },
                    {
                        time: "HASTA QUE EL CUERPO AGUANTE",
                        title: "Música, Baile & Festejo",
                        description: "Seguimos con el ambiente, la música y la plática.",
                        highlight: false,
                        iconType: "party",
                    },
                ],
            },
        },
        {
            type: BlockType.DRESS_CODE,
            variant: "citla-card",
            position: 3,
            isVisible: true,
            styles: {},
            content: {
                eyebrow: "Vestimenta",
                title: "¿Cómo venir vestido?",
                badge: "Libre & Cómodo ✨",
                headline: "Sin código de vestimenta",
                description:
                    "Lo único importante es que vengas cómodo(a) para bailar y pasarla increíble.",
                quote:
                    "Ponte lo que más te guste, traigan sus mejores pasos y ganas de cantar con el norteño.",
                emoji: "💃",
            },
        },
        {
            type: BlockType.TEXT,
            variant: "citla-drinks",
            position: 4,
            isVisible: true,
            styles: {},
            content: {
                eyebrow: "Barra & Drinks",
                title: "Trae tus bebidas favoritas",
                description: "Habrá ambiente increíble toda la noche.",
                icon: "martini",
            },
        },
        {
            type: BlockType.GALLERY,
            variant: "citla-polaroid",
            position: 5,
            isVisible: true,
            styles: {},
            content: {
                eyebrow: "Momentos & Recuerdos",
                title: "Capítulo 23 de Citla",
                items: [
                    {
                        imageUrl: "/img/citla.PNG",
                        caption: "Citla • Edición 23 🤍",
                        rotation: -2,
                    },
                    {
                        imageUrl: "/img/norte-bbs.jpeg",
                        caption: "Sábado 24 de Octubre ✨",
                        rotation: 3,
                    },
                ],
            },
        },
        {
            type: BlockType.GIFTS,
            variant: "citla-amber",
            position: 6,
            isVisible: true,
            styles: {},
            content: {
                eyebrow: "Aviso Importante",
                title: "No olvidar regalo 😉",
                description:
                    "¡Si no llevas regalo no entras! (Es broma... pero si quieres, no es broma 🎁😜).",
                emoji: "🎁",
            },
        },
        {
            type: BlockType.LOCATION,
            variant: "citla-map",
            position: 7,
            isVisible: true,
            styles: {},
            content: {
                eyebrow: "Lugar del Festejo",
                title: "Ubicación & Acceso",
                address: "Priv. Misión de Santa Ana, fracc La Misión",
                mapLabel: "🎉 Fiesta #23 Citla • Abrir Mapa",
                mapsUrl: "https://maps.app.goo.gl/F9DQ2ToXdvTYGsKD8",
                wazeUrl: "https://waze.com/ul?ll=20.5479147,-100.8321122&navigate=yes",
                note: "Al estar fuera de la privada: Mándame un mensaje a mi o a alguien de los invitados.",
            },
        },
        {
            type: BlockType.ATTENDANCE,
            variant: "citla-cta",
            position: 8,
            isVisible: true,
            styles: {},
            content: {
                emoji: "💖🤠✨",
                title: "¿Me acompañas?",
                ctaLabel: "Confirmar mi Asistencia",
                eventSummary: "Sábado 24 de Octubre • 17:00 hrs (5:00 PM)",
            },
        },
        {
            type: BlockType.FOOTER,
            variant: "citla-footer",
            position: 9,
            isVisible: true,
            styles: {},
            content: {
                text: "Con mucho cariño para celebrar los 23 de Citla ✨",
            },
        },
    ],
};

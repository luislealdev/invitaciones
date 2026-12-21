import { Prisma } from "@prisma/client";
import {
    IAttendanceBlockContent,
    ICountdownBlockContent,
    IDressCodeBlockContent,
    IFooterBlockContent,
    IGalleryBlockContent,
    IGalleryItem,
    IGiftsBlockContent,
    IHeroBlockContent,
    IItineraryBlockContent,
    IItineraryItem,
    ILocationBlockContent,
    ITemplateTheme,
    ITextBlockContent,
} from "@/interfaces";

type AnyJsonInput =
    | Prisma.JsonValue
    | Prisma.InputJsonValue
    | Prisma.InputJsonObject
    | undefined;

type JsonRecord = Record<
    string,
    Prisma.JsonValue | Prisma.InputJsonValue | null | undefined
>;

const isJsonRecord = (value: AnyJsonInput): value is JsonRecord => {
    return typeof value === "object" && value !== null && !Array.isArray(value);
};

const getString = (
    record: JsonRecord | null,
    key: string,
    fallback: string = ""
): string => {
    if (!record) return fallback;
    const raw = record[key];
    return typeof raw === "string" ? raw : fallback;
};

const getBoolean = (
    record: JsonRecord | null,
    key: string,
    fallback: boolean
): boolean => {
    if (!record) return fallback;
    const raw = record[key];
    return typeof raw === "boolean" ? raw : fallback;
};

export const parseTheme = (theme?: AnyJsonInput): ITemplateTheme => {
    const rec = isJsonRecord(theme) ? theme : null;
    return {
        preset: getString(rec, "preset", "citla"),
        backgroundColor: getString(rec, "backgroundColor", "#f1ede4"),
        surfaceColor: getString(rec, "surfaceColor", "#ffffff"),
        primaryColor: getString(rec, "primaryColor", "#171717"),
        accentColor: getString(rec, "accentColor", "#ec4899"),
        textColor: getString(rec, "textColor", "#262626"),
        fontDisplay: getString(rec, "fontDisplay", "Maliatons-Regular"),
        fontBody: getString(rec, "fontBody", "Outfit"),
        paperTexture: getBoolean(rec, "paperTexture", true),
    };
};

export const parseHeroContent = (content: AnyJsonInput): IHeroBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    return {
        badge: getString(rec, "badge", "EDICIÓN ESPECIAL"),
        edition: getString(rec, "edition", "VOL. 01"),
        title: getString(rec, "title", "24 de Octubre"),
        subtitle: getString(rec, "subtitle", "Desliza para ver los detalles"),
        dateLabel: getString(rec, "dateLabel", "24 de Octubre"),
        timeLabel: getString(rec, "timeLabel", "Sábado • 17:00 hrs"),
        heroImageUrl: getString(rec, "heroImageUrl", "/placeholder.jpg"),
        overlayImageUrl: getString(rec, "overlayImageUrl", "/img/birthday.png"),
        primaryCtaLabel: getString(rec, "primaryCtaLabel", "Confirmar Asistencia"),
        secondaryCtaLabel: getString(rec, "secondaryCtaLabel", "Ver Ubicación"),
        showDecorations: getBoolean(rec, "showDecorations", true),
    };
};

export const parseCountdownContent = (
    content: AnyJsonInput
): ICountdownBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    return {
        label: getString(rec, "label", "Cuenta Regresiva para la Fiesta"),
        targetDate: getString(rec, "targetDate", "2026-10-24T17:00:00"),
    };
};

export const parseItineraryContent = (
    content: AnyJsonInput
): IItineraryBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    const rawItems = rec?.items;
    const items: IItineraryItem[] = [];

    if (Array.isArray(rawItems)) {
        for (const entry of rawItems) {
            if (isJsonRecord(entry)) {
                const iconRaw = getString(entry, "iconType", "party");
                const iconType: IItineraryItem["iconType"] =
                    iconRaw === "toast" ||
                    iconRaw === "music" ||
                    iconRaw === "cake" ||
                    iconRaw === "party"
                        ? iconRaw
                        : "party";

                items.push({
                    time: getString(entry, "time", "17:00 HRS"),
                    title: getString(entry, "title", "Momento del evento"),
                    description: getString(entry, "description", ""),
                    badge: getString(entry, "badge") || undefined,
                    highlight: getBoolean(entry, "highlight", false),
                    iconType,
                });
            }
        }
    }

    return {
        eyebrow: getString(rec, "eyebrow", "Itinerario"),
        title: getString(rec, "title", "El Plan de la Fiesta"),
        items,
    };
};

export const parseDressCodeContent = (
    content: AnyJsonInput
): IDressCodeBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    return {
        eyebrow: getString(rec, "eyebrow", "Vestimenta"),
        title: getString(rec, "title", "¿Cómo venir vestido?"),
        badge: getString(rec, "badge", "Libre & Cómodo ✨"),
        headline: getString(rec, "headline", "Sin código de vestimenta"),
        description: getString(
            rec,
            "description",
            "Lo único importante es que vengas cómodo para disfrutar."
        ),
        quote: getString(rec, "quote", ""),
        emoji: getString(rec, "emoji", "💃"),
    };
};

export const parseTextContent = (content: AnyJsonInput): ITextBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    return {
        eyebrow: getString(rec, "eyebrow", "Detalles"),
        title: getString(rec, "title", "Información adicional"),
        description: getString(rec, "description") || undefined,
        icon: getString(rec, "icon", "martini"),
    };
};

export const parseGalleryContent = (
    content: AnyJsonInput
): IGalleryBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    const rawItems = rec?.items;
    const items: IGalleryItem[] = [];

    if (Array.isArray(rawItems)) {
        for (const entry of rawItems) {
            if (isJsonRecord(entry)) {
                const rawRotation = entry.rotation;
                items.push({
                    imageUrl: getString(entry, "imageUrl", "/placeholder.jpg"),
                    caption: getString(entry, "caption", ""),
                    rotation: typeof rawRotation === "number" ? rawRotation : 0,
                });
            }
        }
    }

    return {
        eyebrow: getString(rec, "eyebrow", "Momentos & Recuerdos"),
        title: getString(rec, "title", "Galería"),
        items,
    };
};

export const parseGiftsContent = (content: AnyJsonInput): IGiftsBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    return {
        eyebrow: getString(rec, "eyebrow", "Aviso Importante"),
        title: getString(rec, "title", "Mesa de regalos"),
        description: getString(rec, "description", ""),
        emoji: getString(rec, "emoji", "🎁"),
        bankClabe: getString(rec, "bankClabe") || undefined,
    };
};

export const parseLocationContent = (
    content: AnyJsonInput
): ILocationBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    return {
        eyebrow: getString(rec, "eyebrow", "Lugar del Festejo"),
        title: getString(rec, "title", "Ubicación & Acceso"),
        address: getString(rec, "address", "Dirección por confirmar"),
        mapLabel: getString(rec, "mapLabel", "Abrir Mapa"),
        mapsUrl: getString(rec, "mapsUrl", "https://maps.google.com"),
        wazeUrl: getString(rec, "wazeUrl", "https://waze.com"),
        note: getString(rec, "note", ""),
    };
};

export const parseAttendanceContent = (
    content: AnyJsonInput
): IAttendanceBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    return {
        emoji: getString(rec, "emoji", "💖🤠✨"),
        title: getString(rec, "title", "¿Me acompañas?"),
        ctaLabel: getString(rec, "ctaLabel", "Confirmar mi Asistencia"),
        eventSummary: getString(rec, "eventSummary", ""),
    };
};

export const parseFooterContent = (
    content: AnyJsonInput
): IFooterBlockContent => {
    const rec = isJsonRecord(content) ? content : null;
    return {
        text: getString(rec, "text", "Hecho con cariño ✨"),
    };
};

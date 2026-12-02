import { BlockType, Prisma } from "@prisma/client";

export interface ITemplateTheme {
    preset?: string;
    backgroundColor?: string;
    surfaceColor?: string;
    primaryColor?: string;
    accentColor?: string;
    textColor?: string;
    fontDisplay?: string;
    fontBody?: string;
    paperTexture?: boolean;
}

export interface IHeroBlockContent {
    badge: string;
    edition: string;
    title: string;
    subtitle: string;
    dateLabel: string;
    timeLabel: string;
    heroImageUrl: string;
    overlayImageUrl: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    showDecorations: boolean;
}

export interface ICountdownBlockContent {
    label: string;
    targetDate: string;
}

export interface IItineraryItem {
    time: string;
    title: string;
    description: string;
    badge?: string;
    highlight?: boolean;
    iconType?: "toast" | "music" | "cake" | "party";
}

export interface IItineraryBlockContent {
    eyebrow: string;
    title: string;
    items: IItineraryItem[];
}

export interface IDressCodeBlockContent {
    eyebrow: string;
    title: string;
    badge: string;
    headline: string;
    description: string;
    quote: string;
    emoji: string;
}

export interface ITextBlockContent {
    eyebrow: string;
    title: string;
    description?: string;
    icon?: string;
}

export interface IGalleryItem {
    imageUrl: string;
    caption: string;
    rotation?: number;
}

export interface IGalleryBlockContent {
    eyebrow: string;
    title: string;
    items: IGalleryItem[];
}

export interface IGiftsBlockContent {
    eyebrow: string;
    title: string;
    description: string;
    emoji: string;
    bankClabe?: string;
}

export interface ILocationBlockContent {
    eyebrow: string;
    title: string;
    address: string;
    mapLabel: string;
    mapsUrl: string;
    wazeUrl: string;
    note: string;
}

export interface IAttendanceBlockContent {
    emoji: string;
    title: string;
    ctaLabel: string;
    eventSummary: string;
}

export interface IFooterBlockContent {
    text: string;
}

export interface IRenderableBlock {
    id?: number;
    type: BlockType;
    variant: string;
    position: number;
    content: Prisma.JsonValue | Prisma.InputJsonObject;
    styles: Prisma.JsonValue | Prisma.InputJsonObject;
    isVisible: boolean;
}

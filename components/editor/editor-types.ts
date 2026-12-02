import { BlockType, EventType, InvitationStatus, Prisma } from "@prisma/client";
import { ITemplateTheme } from "@/interfaces";

export interface EditableBlock {
    clientKey: string;
    id?: number;
    type: BlockType;
    variant: string;
    position: number;
    content: Prisma.InputJsonObject;
    styles: Prisma.InputJsonObject;
    isVisible: boolean;
}

export interface EditorInitialData {
    mode: "invitation" | "template";
    id?: number;
    name: string;
    slug: string;
    eventType: EventType;
    theme: ITemplateTheme;
    blocks: EditableBlock[];
    // Campos específicos de invitación
    templateId?: number;
    templateName?: string;
    eventDate?: string;
    timezone?: string;
    soundtrack?: string;
    status?: InvitationStatus;
    // Campos específicos de plantilla
    description?: string;
    previewUrl?: string;
    isActive?: boolean;
}

const cloneInputValue = (
    value: Prisma.JsonValue | Prisma.InputJsonValue | null | undefined
): Prisma.InputJsonValue | null => {
    if (
        value === undefined ||
        value === null ||
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
    ) {
        return value ?? null;
    }

    if (Array.isArray(value)) {
        return value.map((item) => cloneInputValue(item));
    }

    if (typeof value === "object") {
        const result: Record<string, Prisma.InputJsonValue | null> = {};
        for (const [key, entry] of Object.entries(value)) {
            if (entry !== undefined) {
                result[key] = cloneInputValue(entry);
            }
        }
        return result;
    }

    return null;
};

export const jsonValueToInputObject = (
    value: Prisma.JsonValue | Prisma.InputJsonObject | undefined
): Prisma.InputJsonObject => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return {};
    }

    const result: Record<string, Prisma.InputJsonValue | null> = {};
    for (const [key, entry] of Object.entries(value)) {
        if (entry !== undefined) {
            result[key] = cloneInputValue(entry);
        }
    }
    return result;
};

export const themeToInputJsonObject = (
    theme: ITemplateTheme
): Prisma.InputJsonObject => {
    return {
        ...(theme.preset !== undefined ? { preset: theme.preset } : {}),
        ...(theme.backgroundColor !== undefined ? { backgroundColor: theme.backgroundColor } : {}),
        ...(theme.surfaceColor !== undefined ? { surfaceColor: theme.surfaceColor } : {}),
        ...(theme.primaryColor !== undefined ? { primaryColor: theme.primaryColor } : {}),
        ...(theme.accentColor !== undefined ? { accentColor: theme.accentColor } : {}),
        ...(theme.textColor !== undefined ? { textColor: theme.textColor } : {}),
        ...(theme.fontDisplay !== undefined ? { fontDisplay: theme.fontDisplay } : {}),
        ...(theme.fontBody !== undefined ? { fontBody: theme.fontBody } : {}),
        ...(theme.paperTexture !== undefined ? { paperTexture: theme.paperTexture } : {}),
    };
};

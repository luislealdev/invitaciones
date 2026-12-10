import type { Worksheet } from "exceljs";

import { GuestRow, guestRowSchema } from "@/schema/attendance.schema";

type GuestField = keyof GuestRow;
type GuestCandidate = { line: number; values: Partial<Record<GuestField, string>> };

export interface IGuestImportPreview {
    valid: GuestRow[];
    errors: { line: number; message: string }[];
}

export const GUEST_TEMPLATE_HEADERS = ["Nombre", "Teléfono", "Correo", "Lugares"];

// Encabezados aceptados (sin acentos, espacios ni mayúsculas).
const HEADER_ALIASES: Record<string, GuestField> = {
    nombre: "name",
    nombrecompleto: "name",
    invitado: "name",
    name: "name",
    telefono: "phone",
    celular: "phone",
    whatsapp: "phone",
    movil: "phone",
    numero: "phone",
    phone: "phone",
    correo: "email",
    correoelectronico: "email",
    email: "email",
    mail: "email",
    lugares: "maxAttendees",
    pases: "maxAttendees",
    boletos: "maxAttendees",
    personas: "maxAttendees",
};

const normalizeHeader = (text: string) =>
    text
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

const buildPreview = (candidates: GuestCandidate[]): IGuestImportPreview => {
    const preview: IGuestImportPreview = { valid: [], errors: [] };

    for (const { line, values } of candidates) {
        const result = guestRowSchema.safeParse({
            name: values.name ?? "",
            phone: values.phone ?? "",
            email: values.email ?? "",
            maxAttendees: values.maxAttendees ? Number(values.maxAttendees) : 1,
        });

        if (result.success) {
            preview.valid.push(result.data);
        } else {
            preview.errors.push({ line, message: result.error.issues[0]?.message || "Fila inválida" });
        }
    }

    return preview;
};

// La primera fila son los encabezados; el orden de las columnas no importa.
export const previewFromWorksheet = (sheet: Worksheet) => {
    const columns = new Map<GuestField, number>();
    sheet.getRow(1).eachCell((cell, columnNumber) => {
        const field = HEADER_ALIASES[normalizeHeader(cell.text)];
        if (field && !columns.has(field)) {
            columns.set(field, columnNumber);
        }
    });

    if (!columns.has("name") || (!columns.has("phone") && !columns.has("email"))) {
        return {
            ok: false as const,
            message: "La primera fila debe tener las columnas Nombre y Teléfono o Correo",
        };
    }

    const candidates: GuestCandidate[] = [];
    sheet.eachRow((row, line) => {
        if (line === 1) return;
        const values: GuestCandidate["values"] = {};
        columns.forEach((columnNumber, field) => {
            values[field] = row.getCell(columnNumber).text.trim();
        });
        candidates.push({ line, values });
    });

    return { ok: true as const, preview: buildPreview(candidates) };
};

// Una línea por invitado: "Nombre, teléfono, correo, lugares" en cualquier orden,
// o solo el número (el nombre toma el número para poder identificarlo).
export const previewFromText = (text: string): IGuestImportPreview => {
    const candidates = text
        .split(/\r?\n/)
        .map((raw, index) => ({ raw: raw.trim(), line: index + 1 }))
        .filter(({ raw }) => raw !== "")
        .map(({ raw, line }): GuestCandidate => {
            const values: GuestCandidate["values"] = {};
            const nameParts: string[] = [];

            for (const part of raw.split(/[,;\t]/).map((item) => item.trim()).filter(Boolean)) {
                if (part.includes("@")) values.email = part;
                else if (/^\d{1,2}$/.test(part)) values.maxAttendees = part;
                else if (/^\+?[\d\s\-()]{7,}$/.test(part)) values.phone = part;
                else nameParts.push(part);
            }

            values.name = nameParts.join(" ") || values.phone || values.email || "";
            return { line, values };
        });

    return buildPreview(candidates);
};

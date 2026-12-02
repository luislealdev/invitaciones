import { z } from "zod";
import { Prisma } from "@prisma/client";

const jsonValueSchema: z.ZodType<Prisma.InputJsonValue | null> = z.lazy(() =>
    z.union([
        z.string(),
        z.number(),
        z.boolean(),
        z.null(),
        z.array(jsonValueSchema),
        z.record(z.string(), jsonValueSchema),
    ])
);

const jsonRecordSchema = z.record(z.string(), jsonValueSchema);

export const jsonObjectSchema = z
    .union([z.string(), jsonRecordSchema])
    .transform((value, ctx): Prisma.InputJsonObject => {
        if (typeof value !== "string") {
            return value;
        }

        const trimmed = value.trim();
        if (!trimmed) {
            return {};
        }

        try {
            const parsed: unknown = JSON.parse(trimmed);
            if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "El valor JSON debe ser un objeto válido",
                });
                return z.NEVER;
            }

            const validated = jsonRecordSchema.safeParse(parsed);
            if (!validated.success) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Formato JSON inválido",
                });
                return z.NEVER;
            }

            return validated.data;
        } catch {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Formato JSON inválido",
            });
            return z.NEVER;
        }
    });

const toInputJsonNullable = (value: Prisma.JsonValue): Prisma.InputJsonValue | null => {
    if (
        value === null ||
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
    ) {
        return value;
    }

    if (Array.isArray(value)) {
        return value.map((item) => toInputJsonNullable(item));
    }

    const result: Record<string, Prisma.InputJsonValue | null> = {};
    for (const [key, entry] of Object.entries(value)) {
        if (entry !== undefined) {
            result[key] = toInputJsonNullable(entry);
        }
    }
    return result;
};

export const toInputJsonValue = (
    value: Prisma.JsonValue | undefined
): Prisma.InputJsonValue => {
    if (value === undefined || value === null) {
        return {};
    }
    return toInputJsonNullable(value) ?? {};
};

export const positiveIdSchema = z
    .number({ invalid_type_error: "El identificador debe ser numérico" })
    .int("El identificador debe ser entero")
    .positive("El identificador es inválido");

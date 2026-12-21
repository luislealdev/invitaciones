"use client";

import { ChangeEvent, useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { z } from "zod";
import { Loader2, Music2, Upload, X } from "lucide-react";

import { getUploadSignature, saveAsset } from "@/actions/asset";
import {
    LOCAL_AUDIO_ASSETS,
    LOCAL_IMAGE_ASSETS,
} from "@/lib/templates/citla-preset";
import {
    ASSET_UPLOAD_RULES,
    AssetKind,
    assetUploadSchema,
    assetUrlSchema,
} from "@/schema/asset.schema";
import { ProgressBar } from "@/components/saas/Loaders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AssetLibrary } from "./AssetLibrary";

interface AssetPickerProps {
    kind: AssetKind;
    value: string;
    onChange: (url: string) => void;
    label: string;
    placeholder?: string;
}

// Campos de la respuesta de Cloudinary que se guardan en la biblioteca.
const cloudinaryUploadSchema = z.object({
    secure_url: z.string(),
    public_id: z.string(),
    version: z.number(),
    signature: z.string(),
    format: z.string().optional(),
    bytes: z.number(),
});

export function AssetPicker({
    kind,
    value,
    onChange,
    label,
    placeholder,
}: AssetPickerProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    // Al subir un archivo se vuelve a montar la biblioteca para que lo incluya.
    const [libraryVersion, setLibraryVersion] = useState(0);

    const urlCheck = assetUrlSchema.safeParse(value);
    const isImage = kind === "image";

    const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        const parsedFile = assetUploadSchema.safeParse({
            kind,
            fileType: file.type,
            fileSize: file.size,
        });
        if (!parsedFile.success) {
            toast.error(parsedFile.error.issues[0]?.message || "Archivo inválido");
            return;
        }

        setIsUploading(true);
        try {
            const signatureResult = await getUploadSignature(parsedFile.data);
            if (!signatureResult.ok || !signatureResult.data) {
                toast.error(signatureResult.message);
                return;
            }

            const { cloudName, apiKey, resourceType, signature, allowed_formats, folder, timestamp } =
                signatureResult.data;

            const formData = new FormData();
            formData.append("file", file);
            formData.append("api_key", apiKey);
            formData.append("allowed_formats", allowed_formats);
            formData.append("folder", folder);
            formData.append("timestamp", String(timestamp));
            formData.append("signature", signature);

            const response = await fetch(
                `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
                { method: "POST", body: formData }
            );
            const body: unknown = await response.json();
            const uploaded = cloudinaryUploadSchema.safeParse(body);

            if (!response.ok || !uploaded.success) {
                console.error("[ASSET_UPLOAD_ERROR]:", body);
                toast.error("No se pudo subir el archivo. Intenta con otro.");
                return;
            }

            const { secure_url, public_id, version, signature: uploadSignature, format, bytes } = uploaded.data;
            onChange(secure_url);

            const saved = await saveAsset({
                kind,
                publicId: public_id,
                version,
                signature: uploadSignature,
                url: secure_url,
                format,
                bytes,
            });
            if (saved.ok) {
                toast.success(isImage ? "Imagen subida a tus archivos" : "Audio subido a tus archivos");
                setLibraryVersion((current) => current + 1);
            } else {
                toast.warning(`El archivo se usará, pero no se guardó en tu biblioteca: ${saved.message}`);
            }
        } catch (error: unknown) {
            console.error("[ASSET_UPLOAD_ERROR]:", error);
            toast.error("No se pudo subir el archivo. Revisa tu conexión.");
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="space-y-2">
            <Label className="text-xs font-medium">{label}</Label>

            <div className="flex items-center gap-1.5">
                <Input
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={
                        placeholder ||
                        (isImage
                            ? "https://... o sube una imagen"
                            : "/songs/beso.mp3 o https://...")
                    }
                    aria-invalid={!urlCheck.success}
                    className="h-9 text-xs bg-card"
                />
                {value && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onChange("")}
                        title="Limpiar"
                        aria-label="Limpiar valor"
                        className="shrink-0 cursor-pointer"
                    >
                        <X className="size-3.5" />
                    </Button>
                )}
            </div>

            {!urlCheck.success && (
                <p className="text-[11px] text-destructive">{urlCheck.error.issues[0]?.message}</p>
            )}

            {isImage && value && urlCheck.success && (
                failedUrl === value ? (
                    <p className="text-[11px] text-destructive">
                        No se pudo cargar la imagen. Verifica que el enlace abra directamente el archivo
                        (termina en .jpg, .png, .webp…) y no una página web.
                    </p>
                ) : (
                    <Image
                        src={value}
                        alt={`Vista previa de ${label}`}
                        width={160}
                        height={160}
                        onError={() => setFailedUrl(value)}
                        className="h-20 w-auto max-w-full rounded-lg border border-border bg-brand-5 object-contain"
                    />
                )
            )}

            <input
                ref={fileInputRef}
                type="file"
                accept={ASSET_UPLOAD_RULES[kind].accept}
                onChange={handleFileChange}
                className="hidden"
                tabIndex={-1}
                aria-hidden="true"
            />
            <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full gap-1.5 text-xs cursor-pointer"
            >
                {isUploading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                ) : (
                    <Upload className="size-3.5" />
                )}
                <span>
                    {isUploading
                        ? "Subiendo…"
                        : isImage
                          ? "Subir imagen desde mi dispositivo"
                          : "Subir audio desde mi dispositivo"}
                </span>
            </Button>

            {isUploading && (
                <ProgressBar
                    indeterminate
                    label={
                        isImage
                            ? "Subiendo imagen a tu biblioteca…"
                            : "Subiendo audio a tu biblioteca…"
                    }
                />
            )}

            <AssetLibrary key={libraryVersion} kind={kind} value={value} onSelect={onChange} />

            {isImage ? (
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {LOCAL_IMAGE_ASSETS.map((asset) => {
                        const isSelected = value === asset.url;
                        return (
                            <button
                                key={asset.url}
                                type="button"
                                onClick={() => onChange(asset.url)}
                                title={asset.label}
                                className={`relative aspect-square overflow-hidden rounded-lg border bg-brand-5 transition cursor-pointer ${
                                    isSelected
                                        ? "border-primary ring-2 ring-brand-1"
                                        : "border-border hover:border-foreground/40"
                                }`}
                            >
                                <Image
                                    src={asset.url}
                                    alt={asset.label}
                                    width={80}
                                    height={80}
                                    className="h-full w-full object-cover"
                                />
                            </button>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-wrap gap-1.5 pt-1">
                    {LOCAL_AUDIO_ASSETS.map((asset) => {
                        const isSelected = value === asset.url;
                        return (
                            <button
                                key={asset.url}
                                type="button"
                                onClick={() => onChange(asset.url)}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                                    isSelected
                                        ? "border-primary bg-brand-2 text-foreground"
                                        : "border-border bg-brand-5/50 text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                <Music2 className="size-3" />
                                <span>{asset.label}</span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

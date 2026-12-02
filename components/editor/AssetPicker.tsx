"use client";

import Image from "next/image";
import { Music2, X } from "lucide-react";

import {
    LOCAL_AUDIO_ASSETS,
    LOCAL_IMAGE_ASSETS,
} from "@/lib/templates/citla-preset";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AssetPickerProps {
    kind: "image" | "audio";
    value: string;
    onChange: (url: string) => void;
    label: string;
    placeholder?: string;
}

export function AssetPicker({
    kind,
    value,
    onChange,
    label,
    placeholder,
}: AssetPickerProps) {
    return (
        <div className="space-y-2">
            <Label className="text-xs font-medium">{label}</Label>

            <div className="flex items-center gap-1.5">
                <Input
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={
                        placeholder ||
                        (kind === "image"
                            ? "/img/citla.PNG o https://..."
                            : "/songs/beso.mp3 o https://...")
                    }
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

            {kind === "image" ? (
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

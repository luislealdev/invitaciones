"use client";

import { EventType, InvitationStatus } from "@prisma/client";
import { RefreshCw } from "lucide-react";

import { ITemplateTheme } from "@/interfaces";
import {
    FONT_DISPLAY_OPTIONS,
    THEME_PRESETS,
    TIMEZONE_OPTIONS,
} from "@/lib/templates/block-defaults";
import {
    EVENT_TYPE_OPTIONS,
    INVITATION_STATUS_LABELS,
} from "@/lib/templates/event-labels";
import { generateSlug } from "@/utils/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AssetPicker } from "./AssetPicker";

interface GeneralSettingsFormProps {
    mode: "invitation" | "template";
    name: string;
    slug: string;
    eventType: EventType;
    theme: ITemplateTheme;
    // Invitación
    status?: InvitationStatus;
    eventDate?: string;
    timezone?: string;
    soundtrack?: string;
    // Plantilla
    description?: string;
    previewUrl?: string;
    isActive?: boolean;
    onChangeField: (field: string, value: string | boolean | EventType | InvitationStatus) => void;
    onChangeTheme: (theme: ITemplateTheme) => void;
}

export function GeneralSettingsForm({
    mode,
    name,
    slug,
    eventType,
    theme,
    status = InvitationStatus.DRAFT,
    eventDate = "",
    timezone = "America/Mexico_City",
    soundtrack = "",
    description = "",
    previewUrl = "",
    isActive = true,
    onChangeField,
    onChangeTheme,
}: GeneralSettingsFormProps) {
    return (
        <div className="space-y-5 p-4">
            <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {mode === "invitation" ? "Datos de la invitación" : "Datos de la plantilla"}
                </h3>

                <div className="space-y-1.5">
                    <Label htmlFor="settings-name" className="text-xs">
                        Nombre *
                    </Label>
                    <Input
                        id="settings-name"
                        value={name}
                        onChange={(e) => onChangeField("name", e.target.value)}
                        className="h-9 text-xs bg-card"
                    />
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="settings-slug" className="text-xs">
                            Slug (URL)
                        </Label>
                        <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => onChangeField("slug", generateSlug(name))}
                            className="gap-1 text-[11px] cursor-pointer"
                        >
                            <RefreshCw className="size-3" />
                            <span>Regenerar</span>
                        </Button>
                    </div>
                    <Input
                        id="settings-slug"
                        value={slug}
                        onChange={(e) => onChangeField("slug", e.target.value)}
                        className="h-9 text-xs font-mono bg-card"
                    />
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs">Tipo de evento</Label>
                    <Select
                        value={eventType}
                        items={EVENT_TYPE_OPTIONS}
                        onValueChange={(value) => {
                            if (value) {
                                onChangeField("eventType", value as EventType);
                            }
                        }}
                    >
                        <SelectTrigger className="w-full h-9 text-xs bg-card">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {EVENT_TYPE_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {mode === "invitation" ? (
                    <>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Estado</Label>
                            <Select
                                value={status}
                                items={INVITATION_STATUS_LABELS}
                                onValueChange={(value) => {
                                    if (value) {
                                        onChangeField("status", value as InvitationStatus);
                                    }
                                }}
                            >
                                <SelectTrigger className="w-full h-9 text-xs bg-card">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={InvitationStatus.DRAFT}>
                                        {INVITATION_STATUS_LABELS.DRAFT}
                                    </SelectItem>
                                    <SelectItem value={InvitationStatus.PUBLISHED}>
                                        {INVITATION_STATUS_LABELS.PUBLISHED}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="settings-event-date" className="text-xs">
                                Fecha y hora del evento
                            </Label>
                            <Input
                                id="settings-event-date"
                                type="datetime-local"
                                value={eventDate}
                                onChange={(e) => onChangeField("eventDate", e.target.value)}
                                className="w-full min-w-0 h-9 text-xs bg-card"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs">Zona horaria</Label>
                            <Select
                                value={timezone}
                                items={TIMEZONE_OPTIONS}
                                onValueChange={(value) => {
                                    if (value) {
                                        onChangeField("timezone", String(value));
                                    }
                                }}
                            >
                                <SelectTrigger className="w-full h-9 text-xs bg-card">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {TIMEZONE_OPTIONS.map((tz) => (
                                        <SelectItem key={tz.value} value={tz.value}>
                                            {tz.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <AssetPicker
                            kind="audio"
                            label="Música de fondo (Soundtrack)"
                            value={soundtrack}
                            onChange={(val) => onChangeField("soundtrack", val)}
                        />
                    </>
                ) : (
                    <>
                        <div className="space-y-1.5">
                            <Label htmlFor="settings-description" className="text-xs">
                                Descripción
                            </Label>
                            <Textarea
                                id="settings-description"
                                rows={3}
                                value={description}
                                onChange={(e) => onChangeField("description", e.target.value)}
                                className="text-xs bg-card resize-none"
                            />
                        </div>

                        <AssetPicker
                            kind="image"
                            label="Imagen de portada en catálogo"
                            value={previewUrl}
                            onChange={(val) => onChangeField("previewUrl", val)}
                        />

                        <div className="flex items-center justify-between rounded-xl border border-border bg-brand-5/40 p-3">
                            <div>
                                <p className="text-xs font-semibold text-foreground">
                                    Plantilla activa
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    Visible para los usuarios en el catálogo.
                                </p>
                            </div>
                            <Switch
                                checked={isActive}
                                onCheckedChange={(checked) => onChangeField("isActive", checked)}
                            />
                        </div>
                    </>
                )}
            </div>

            <div className="border-t border-border pt-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Tema visual y tipografía
                </h3>

                <div className="grid grid-cols-1 gap-2">
                    {THEME_PRESETS.map((preset) => {
                        const isSelected = theme.preset === preset.key;
                        return (
                            <button
                                key={preset.key}
                                type="button"
                                onClick={() => onChangeTheme(preset.theme)}
                                className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                                    isSelected
                                        ? "border-primary bg-brand-2/40 ring-1 ring-primary"
                                        : "border-border bg-card hover:bg-brand-5/50"
                                }`}
                            >
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-foreground">
                                        {preset.label}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground truncate">
                                        {preset.description}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    {preset.swatchClasses.map((swatch, idx) => (
                                        <span
                                            key={`${preset.key}-${idx}`}
                                            className={`size-4 rounded-full border border-border ${swatch}`}
                                        />
                                    ))}
                                </div>
                            </button>
                        );
                    })}
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs">Fuente de títulos</Label>
                    <Select
                        value={theme.fontDisplay || "Outfit"}
                        items={FONT_DISPLAY_OPTIONS}
                        onValueChange={(value) => {
                            if (value) {
                                onChangeTheme({
                                    ...theme,
                                    fontDisplay: String(value),
                                });
                            }
                        }}
                    >
                        <SelectTrigger className="w-full h-9 text-xs bg-card">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {FONT_DISPLAY_OPTIONS.map((font) => (
                                <SelectItem key={font.value} value={font.value}>
                                    {font.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-brand-5/40 p-3">
                    <div>
                        <p className="text-xs font-semibold text-foreground">
                            Textura de papel y banderillas
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            Aplica el fondo artesanal clásico al lienzo.
                        </p>
                    </div>
                    <Switch
                        checked={Boolean(theme.paperTexture)}
                        onCheckedChange={(checked) =>
                            onChangeTheme({
                                ...theme,
                                paperTexture: checked,
                            })
                        }
                    />
                </div>
            </div>
        </div>
    );
}

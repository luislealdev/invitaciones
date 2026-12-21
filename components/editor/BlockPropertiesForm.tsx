"use client";

import { BlockType, Prisma } from "@prisma/client";
import { Copy, Plus, SlidersHorizontal, Trash2 } from "lucide-react";

import {
    IItineraryItem,
    IGalleryItem,
} from "@/interfaces";
import { BLOCK_TYPE_META } from "@/lib/templates/block-defaults";
import {
    parseAttendanceContent,
    parseCountdownContent,
    parseDressCodeContent,
    parseFooterContent,
    parseGalleryContent,
    parseGiftsContent,
    parseHeroContent,
    parseItineraryContent,
    parseLocationContent,
    parseTextContent,
} from "@/components/invitation-renderer/block-parsers";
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
import { EditableBlock } from "./editor-types";

interface BlockPropertiesFormProps {
    block: EditableBlock | null;
    onUpdateContent: (nextContent: Prisma.InputJsonObject) => void;
    onToggleVisibility: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
}

const ITINERARY_ICON_LABELS: Record<NonNullable<IItineraryItem["iconType"]>, string> = {
    toast: "Brindis",
    music: "Música",
    cake: "Pastel",
    party: "Fiesta",
};

const serializeItineraryItems = (items: IItineraryItem[]): Prisma.InputJsonArray => {
    return items.map((item) => ({
        time: item.time,
        title: item.title,
        description: item.description,
        highlight: Boolean(item.highlight),
        iconType: item.iconType ?? "party",
        ...(item.badge ? { badge: item.badge } : {}),
    }));
};

const serializeGalleryItems = (items: IGalleryItem[]): Prisma.InputJsonArray => {
    return items.map((item) => ({
        imageUrl: item.imageUrl,
        caption: item.caption,
        ...(item.rotation !== undefined ? { rotation: item.rotation } : {}),
    }));
};

export function BlockPropertiesForm({
    block,
    onUpdateContent,
    onToggleVisibility,
    onDuplicate,
    onDelete,
}: BlockPropertiesFormProps) {
    if (!block) {
        return (
            <div className="flex flex-col items-center justify-center p-8 text-center space-y-2 h-full">
                <div className="flex size-10 items-center justify-center rounded-xl bg-brand-5 text-muted-foreground border border-border">
                    <SlidersHorizontal className="size-4" />
                </div>
                <p className="text-xs font-semibold text-foreground">
                    Selecciona un bloque
                </p>
                <p className="text-[11px] text-muted-foreground max-w-[220px]">
                    Haz clic sobre cualquier sección en el lienzo o en la lista de capas para editar sus propiedades.
                </p>
            </div>
        );
    }

    const meta = BLOCK_TYPE_META[block.type];

    const renderBlockFields = () => {
        switch (block.type) {
            case BlockType.HERO: {
                const c = parseHeroContent(block.content);
                const updateHero = (patch: Partial<typeof c>) => {
                    const merged = { ...c, ...patch };
                    onUpdateContent({
                        badge: merged.badge,
                        edition: merged.edition,
                        title: merged.title,
                        subtitle: merged.subtitle,
                        dateLabel: merged.dateLabel,
                        timeLabel: merged.timeLabel,
                        heroImageUrl: merged.heroImageUrl,
                        overlayImageUrl: merged.overlayImageUrl,
                        primaryCtaLabel: merged.primaryCtaLabel,
                        secondaryCtaLabel: merged.secondaryCtaLabel,
                        showDecorations: merged.showDecorations,
                    });
                };

                return (
                    <div className="space-y-3.5">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label className="text-xs">Etiqueta superior</Label>
                                <Input
                                    value={c.badge}
                                    onChange={(e) => updateHero({ badge: e.target.value })}
                                    className="h-9 text-xs bg-card"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Edición</Label>
                                <Input
                                    value={c.edition}
                                    onChange={(e) => updateHero({ edition: e.target.value })}
                                    className="h-9 text-xs bg-card"
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs">Título / Fecha destacada</Label>
                            <Input
                                value={c.dateLabel}
                                onChange={(e) =>
                                    updateHero({ dateLabel: e.target.value, title: e.target.value })
                                }
                                className="h-9 text-xs bg-card"
                            />
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs">Horario / Subtítulo de fecha</Label>
                            <Input
                                value={c.timeLabel}
                                onChange={(e) => updateHero({ timeLabel: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs">Indicador inferior</Label>
                            <Input
                                value={c.subtitle}
                                onChange={(e) => updateHero({ subtitle: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label className="text-xs">Botón principal</Label>
                                <Input
                                    value={c.primaryCtaLabel}
                                    onChange={(e) => updateHero({ primaryCtaLabel: e.target.value })}
                                    className="h-9 text-xs bg-card"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Botón secundario</Label>
                                <Input
                                    value={c.secondaryCtaLabel}
                                    onChange={(e) => updateHero({ secondaryCtaLabel: e.target.value })}
                                    className="h-9 text-xs bg-card"
                                />
                            </div>
                        </div>

                        <AssetPicker
                            kind="image"
                            label="Imagen principal"
                            value={c.heroImageUrl}
                            onChange={(url) => updateHero({ heroImageUrl: url })}
                        />

                        <AssetPicker
                            kind="image"
                            label="Imagen superpuesta (opcional)"
                            value={c.overlayImageUrl}
                            onChange={(url) => updateHero({ overlayImageUrl: url })}
                        />

                        <div className="flex items-center justify-between rounded-xl border border-border bg-brand-5/40 p-3">
                            <span className="text-xs font-medium text-foreground">
                                Decoraciones flotantes (estilo papel)
                            </span>
                            <Switch
                                checked={c.showDecorations}
                                onCheckedChange={(checked) => updateHero({ showDecorations: checked })}
                            />
                        </div>
                    </div>
                );
            }

            case BlockType.COUNTDOWN: {
                const c = parseCountdownContent(block.content);
                return (
                    <div className="space-y-3.5">
                        <div className="space-y-1">
                            <Label className="text-xs">Etiqueta superior</Label>
                            <Input
                                value={c.label}
                                onChange={(e) =>
                                    onUpdateContent({
                                        label: e.target.value,
                                        targetDate: c.targetDate,
                                    })
                                }
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Fecha objetivo</Label>
                            <Input
                                type="datetime-local"
                                value={c.targetDate.slice(0, 16)}
                                onChange={(e) =>
                                    onUpdateContent({
                                        label: c.label,
                                        targetDate: e.target.value,
                                    })
                                }
                                className="w-full min-w-0 h-9 text-xs bg-card"
                            />
                        </div>
                    </div>
                );
            }

            case BlockType.ITINERARY: {
                const c = parseItineraryContent(block.content);
                const updateItinerary = (
                    nextEyebrow: string,
                    nextTitle: string,
                    nextItems: IItineraryItem[]
                ) => {
                    onUpdateContent({
                        eyebrow: nextEyebrow,
                        title: nextTitle,
                        items: serializeItineraryItems(nextItems),
                    });
                };

                return (
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <Label className="text-xs">Subtítulo superior</Label>
                            <Input
                                value={c.eyebrow}
                                onChange={(e) => updateItinerary(e.target.value, c.title, c.items)}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Título de sección</Label>
                            <Input
                                value={c.title}
                                onChange={(e) => updateItinerary(c.eyebrow, e.target.value, c.items)}
                                className="h-9 text-xs bg-card"
                            />
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">
                                    Hitos ({c.items.length})
                                </Label>
                                <Button
                                    type="button"
                                    size="xs"
                                    variant="secondary"
                                    onClick={() =>
                                        updateItinerary(c.eyebrow, c.title, [
                                            ...c.items,
                                            {
                                                time: "20:00 HRS",
                                                title: "Nuevo momento",
                                                description: "",
                                                highlight: false,
                                                iconType: "party",
                                            },
                                        ])
                                    }
                                    className="gap-1 cursor-pointer"
                                >
                                    <Plus className="size-3" />
                                    <span>Agregar hito</span>
                                </Button>
                            </div>

                            {c.items.map((item, idx) => (
                                <div
                                    key={`itinerary-${idx}`}
                                    className="rounded-xl border border-border bg-brand-5/35 p-3 space-y-2"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold text-muted-foreground">
                                            Hito #{idx + 1}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateItinerary(
                                                    c.eyebrow,
                                                    c.title,
                                                    c.items.filter((_, i) => i !== idx)
                                                )
                                            }
                                            className="rounded p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                                            aria-label="Eliminar hito"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>

                                    <Input
                                        value={item.time}
                                        placeholder="Hora"
                                        onChange={(e) => {
                                            const next = [...c.items];
                                            next[idx] = { ...item, time: e.target.value };
                                            updateItinerary(c.eyebrow, c.title, next);
                                        }}
                                        className="h-8 text-xs bg-card"
                                    />
                                    <Input
                                        value={item.title}
                                        placeholder="Título"
                                        onChange={(e) => {
                                            const next = [...c.items];
                                            next[idx] = { ...item, title: e.target.value };
                                            updateItinerary(c.eyebrow, c.title, next);
                                        }}
                                        className="h-8 text-xs bg-card"
                                    />
                                    <Textarea
                                        rows={2}
                                        value={item.description}
                                        placeholder="Descripción"
                                        onChange={(e) => {
                                            const next = [...c.items];
                                            next[idx] = { ...item, description: e.target.value };
                                            updateItinerary(c.eyebrow, c.title, next);
                                        }}
                                        className="text-xs bg-card resize-none"
                                    />

                                    <div className="grid grid-cols-2 gap-2 items-center">
                                        <Select
                                            value={item.iconType || "party"}
                                            items={ITINERARY_ICON_LABELS}
                                            onValueChange={(value) => {
                                                if (!value) return;
                                                const next = [...c.items];
                                                next[idx] = {
                                                    ...item,
                                                    iconType: value as IItineraryItem["iconType"],
                                                };
                                                updateItinerary(c.eyebrow, c.title, next);
                                            }}
                                        >
                                            <SelectTrigger className="w-full h-8 text-xs bg-card">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {Object.entries(ITINERARY_ICON_LABELS).map(([value, label]) => (
                                                    <SelectItem key={value} value={value}>
                                                        {label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>

                                        <div className="flex items-center justify-end gap-2">
                                            <span className="text-[11px] text-muted-foreground">
                                                Destacar
                                            </span>
                                            <Switch
                                                checked={Boolean(item.highlight)}
                                                onCheckedChange={(checked) => {
                                                    const next = [...c.items];
                                                    next[idx] = { ...item, highlight: checked };
                                                    updateItinerary(c.eyebrow, c.title, next);
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            }

            case BlockType.DRESS_CODE: {
                const c = parseDressCodeContent(block.content);
                const updateDressCode = (patch: Partial<typeof c>) => {
                    onUpdateContent({ ...c, ...patch });
                };

                return (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label className="text-xs">Subtítulo superior</Label>
                            <Input
                                value={c.eyebrow}
                                onChange={(e) => updateDressCode({ eyebrow: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Título</Label>
                            <Input
                                value={c.title}
                                onChange={(e) => updateDressCode({ title: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <div className="col-span-2 space-y-1">
                                <Label className="text-xs">Etiqueta</Label>
                                <Input
                                    value={c.badge}
                                    onChange={(e) => updateDressCode({ badge: e.target.value })}
                                    className="h-9 text-xs bg-card"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Emoji</Label>
                                <Input
                                    value={c.emoji}
                                    onChange={(e) => updateDressCode({ emoji: e.target.value })}
                                    className="h-9 text-xs text-center bg-card"
                                />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Indicador principal</Label>
                            <Input
                                value={c.headline}
                                onChange={(e) => updateDressCode({ headline: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Descripción</Label>
                            <Textarea
                                rows={2}
                                value={c.description}
                                onChange={(e) => updateDressCode({ description: e.target.value })}
                                className="text-xs bg-card resize-none"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Frase o nota (opcional)</Label>
                            <Textarea
                                rows={2}
                                value={c.quote}
                                onChange={(e) => updateDressCode({ quote: e.target.value })}
                                className="text-xs bg-card resize-none"
                            />
                        </div>
                    </div>
                );
            }

            case BlockType.TEXT: {
                const c = parseTextContent(block.content);
                const updateText = (patch: Partial<typeof c>) => {
                    const merged = { ...c, ...patch };
                    onUpdateContent({
                        eyebrow: merged.eyebrow,
                        title: merged.title,
                        description: merged.description ?? "",
                        icon: merged.icon ?? "martini",
                    });
                };

                return (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label className="text-xs">Etiqueta superior</Label>
                            <Input
                                value={c.eyebrow}
                                onChange={(e) => updateText({ eyebrow: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Título</Label>
                            <Input
                                value={c.title}
                                onChange={(e) => updateText({ title: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Descripción</Label>
                            <Textarea
                                rows={3}
                                value={c.description || ""}
                                onChange={(e) => updateText({ description: e.target.value })}
                                className="text-xs bg-card resize-none"
                            />
                        </div>
                    </div>
                );
            }

            case BlockType.GALLERY: {
                const c = parseGalleryContent(block.content);
                const updateGallery = (
                    nextEyebrow: string,
                    nextTitle: string,
                    nextItems: IGalleryItem[]
                ) => {
                    onUpdateContent({
                        eyebrow: nextEyebrow,
                        title: nextTitle,
                        items: serializeGalleryItems(nextItems),
                    });
                };

                return (
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <Label className="text-xs">Subtítulo superior</Label>
                            <Input
                                value={c.eyebrow}
                                onChange={(e) => updateGallery(e.target.value, c.title, c.items)}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Título</Label>
                            <Input
                                value={c.title}
                                onChange={(e) => updateGallery(c.eyebrow, e.target.value, c.items)}
                                className="h-9 text-xs bg-card"
                            />
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">
                                    Fotos ({c.items.length})
                                </Label>
                                <Button
                                    type="button"
                                    size="xs"
                                    variant="secondary"
                                    onClick={() =>
                                        updateGallery(c.eyebrow, c.title, [
                                            ...c.items,
                                            {
                                                imageUrl: "/placeholder.jpg",
                                                caption: "Recuerdo especial",
                                                rotation: c.items.length % 2 === 0 ? -2 : 2,
                                            },
                                        ])
                                    }
                                    className="gap-1 cursor-pointer"
                                >
                                    <Plus className="size-3" />
                                    <span>Agregar foto</span>
                                </Button>
                            </div>

                            {c.items.map((item, idx) => (
                                <div
                                    key={`gallery-${idx}`}
                                    className="rounded-xl border border-border bg-brand-5/35 p-3 space-y-2.5"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold text-muted-foreground">
                                            Foto #{idx + 1}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateGallery(
                                                    c.eyebrow,
                                                    c.title,
                                                    c.items.filter((_, i) => i !== idx)
                                                )
                                            }
                                            className="rounded p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                                            aria-label="Eliminar foto"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>

                                    <AssetPicker
                                        kind="image"
                                        label="Imagen"
                                        value={item.imageUrl}
                                        onChange={(url) => {
                                            const next = [...c.items];
                                            next[idx] = { ...item, imageUrl: url };
                                            updateGallery(c.eyebrow, c.title, next);
                                        }}
                                    />

                                    <Input
                                        value={item.caption}
                                        placeholder="Pie de foto"
                                        onChange={(e) => {
                                            const next = [...c.items];
                                            next[idx] = { ...item, caption: e.target.value };
                                            updateGallery(c.eyebrow, c.title, next);
                                        }}
                                        className="h-8 text-xs bg-card"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                );
            }

            case BlockType.GIFTS: {
                const c = parseGiftsContent(block.content);
                const updateGifts = (patch: Partial<typeof c>) => {
                    const merged = { ...c, ...patch };
                    onUpdateContent({
                        eyebrow: merged.eyebrow,
                        title: merged.title,
                        description: merged.description,
                        emoji: merged.emoji,
                        bankClabe: merged.bankClabe ?? "",
                    });
                };

                return (
                    <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                            <div className="col-span-2 space-y-1">
                                <Label className="text-xs">Etiqueta</Label>
                                <Input
                                    value={c.eyebrow}
                                    onChange={(e) => updateGifts({ eyebrow: e.target.value })}
                                    className="h-9 text-xs bg-card"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Emoji</Label>
                                <Input
                                    value={c.emoji}
                                    onChange={(e) => updateGifts({ emoji: e.target.value })}
                                    className="h-9 text-xs text-center bg-card"
                                />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Título</Label>
                            <Input
                                value={c.title}
                                onChange={(e) => updateGifts({ title: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Descripción</Label>
                            <Textarea
                                rows={3}
                                value={c.description}
                                onChange={(e) => updateGifts({ description: e.target.value })}
                                className="text-xs bg-card resize-none"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">CLABE bancaria (opcional)</Label>
                            <Input
                                value={c.bankClabe || ""}
                                onChange={(e) => updateGifts({ bankClabe: e.target.value })}
                                placeholder="012 180 ..."
                                className="h-9 text-xs font-mono bg-card"
                            />
                        </div>
                    </div>
                );
            }

            case BlockType.LOCATION: {
                const c = parseLocationContent(block.content);
                const updateLocation = (patch: Partial<typeof c>) => {
                    onUpdateContent({ ...c, ...patch });
                };

                return (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label className="text-xs">Subtítulo superior</Label>
                            <Input
                                value={c.eyebrow}
                                onChange={(e) => updateLocation({ eyebrow: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Título</Label>
                            <Input
                                value={c.title}
                                onChange={(e) => updateLocation({ title: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Dirección</Label>
                            <Textarea
                                rows={2}
                                value={c.address}
                                onChange={(e) => updateLocation({ address: e.target.value })}
                                className="text-xs bg-card resize-none"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Texto del pin en mapa</Label>
                            <Input
                                value={c.mapLabel}
                                onChange={(e) => updateLocation({ mapLabel: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Enlace Google Maps</Label>
                            <Input
                                value={c.mapsUrl}
                                onChange={(e) => updateLocation({ mapsUrl: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Enlace Waze</Label>
                            <Input
                                value={c.wazeUrl}
                                onChange={(e) => updateLocation({ wazeUrl: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Nota de acceso (opcional)</Label>
                            <Textarea
                                rows={2}
                                value={c.note}
                                onChange={(e) => updateLocation({ note: e.target.value })}
                                className="text-xs bg-card resize-none"
                            />
                        </div>
                    </div>
                );
            }

            case BlockType.ATTENDANCE: {
                const c = parseAttendanceContent(block.content);
                const updateAttendance = (patch: Partial<typeof c>) => {
                    onUpdateContent({ ...c, ...patch });
                };

                return (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label className="text-xs">Emoji superior</Label>
                            <Input
                                value={c.emoji}
                                onChange={(e) => updateAttendance({ emoji: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Título</Label>
                            <Input
                                value={c.title}
                                onChange={(e) => updateAttendance({ title: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Resumen del evento</Label>
                            <Input
                                value={c.eventSummary}
                                onChange={(e) => updateAttendance({ eventSummary: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Texto del botón</Label>
                            <Input
                                value={c.ctaLabel}
                                onChange={(e) => updateAttendance({ ctaLabel: e.target.value })}
                                className="h-9 text-xs bg-card"
                            />
                        </div>
                    </div>
                );
            }

            case BlockType.FOOTER: {
                const c = parseFooterContent(block.content);
                return (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label className="text-xs">Texto del pie de página</Label>
                            <Textarea
                                rows={2}
                                value={c.text}
                                onChange={(e) => onUpdateContent({ text: e.target.value })}
                                className="text-xs bg-card resize-none"
                            />
                        </div>
                    </div>
                );
            }
        }
    };

    return (
        <div className="space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        {meta.label}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                        Posición #{block.position + 1}
                    </p>
                </div>

                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={onDuplicate}
                        title="Duplicar bloque"
                        aria-label="Duplicar bloque"
                        className="cursor-pointer"
                    >
                        <Copy className="size-3.5" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={onDelete}
                        title="Eliminar bloque"
                        aria-label="Eliminar bloque"
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                        <Trash2 className="size-3.5" />
                    </Button>
                </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-brand-5/40 p-3">
                <span className="text-xs font-medium text-foreground">
                    Mostrar este bloque en la invitación
                </span>
                <Switch
                    checked={block.isVisible}
                    onCheckedChange={() => onToggleVisibility()}
                />
            </div>

            {renderBlockFields()}
        </div>
    );
}

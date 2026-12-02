"use client";

import { useRef, useState } from "react";
import { BlockType } from "@prisma/client";
import {
    ArrowDown,
    ArrowUp,
    CalendarClock,
    Copy,
    Eye,
    EyeOff,
    FileText,
    Gift,
    ImageIcon,
    LayoutPanelTop,
    ListOrdered,
    LocateFixed,
    MapPin,
    PanelBottom,
    Plus,
    Shirt,
    Trash2,
    UserCheck,
} from "lucide-react";

import {
    BLOCK_TYPE_META,
    ORDERED_BLOCK_TYPES,
} from "@/lib/templates/block-defaults";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { EditableBlock } from "./editor-types";

interface BlocksSidebarProps {
    blocks: EditableBlock[];
    selectedIndex: number | null;
    onSelect: (index: number) => void;
    onFocusBlock?: (index: number) => void;
    onMove: (index: number, direction: "up" | "down") => void;
    onToggleVisibility: (index: number) => void;
    onDuplicate: (index: number) => void;
    onDelete: (index: number) => void;
    onAddBlock: (type: BlockType) => void;
}

export function BlockTypeIcon({
    type,
    className = "size-4",
}: {
    type: BlockType;
    className?: string;
}) {
    switch (type) {
        case BlockType.HERO:
            return <LayoutPanelTop className={className} />;
        case BlockType.COUNTDOWN:
            return <CalendarClock className={className} />;
        case BlockType.ITINERARY:
            return <ListOrdered className={className} />;
        case BlockType.DRESS_CODE:
            return <Shirt className={className} />;
        case BlockType.TEXT:
            return <FileText className={className} />;
        case BlockType.GALLERY:
            return <ImageIcon className={className} />;
        case BlockType.GIFTS:
            return <Gift className={className} />;
        case BlockType.LOCATION:
            return <MapPin className={className} />;
        case BlockType.ATTENDANCE:
            return <UserCheck className={className} />;
        case BlockType.FOOTER:
            return <PanelBottom className={className} />;
    }
}

export function BlocksSidebar({
    blocks,
    selectedIndex,
    onSelect,
    onFocusBlock,
    onMove,
    onToggleVisibility,
    onDuplicate,
    onDelete,
    onAddBlock,
}: BlocksSidebarProps) {
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
    const lastTapRef = useRef<{ index: number; time: number } | null>(null);

    const handleCardClick = (index: number) => {
        const now = Date.now();
        const prev = lastTapRef.current;

        if (prev && prev.index === index && now - prev.time < 350) {
            lastTapRef.current = null;
            onSelect(index);
            onFocusBlock?.(index);
            return;
        }

        lastTapRef.current = { index, time: now };
        onSelect(index);
    };

    return (
        <div className="flex h-full min-h-0 flex-col bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3 shrink-0">
                <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Capas y bloques
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                        {blocks.length} {blocks.length === 1 ? "bloque" : "bloques"}
                    </p>
                </div>

                <Button
                    type="button"
                    size="sm"
                    onClick={() => setIsAddDialogOpen(true)}
                    className="gap-1 cursor-pointer"
                >
                    <Plus className="size-3.5 text-brand-1" />
                    <span>Agregar</span>
                </Button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 space-y-1.5">
                {blocks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                        No hay bloques aún. Haz clic en &ldquo;Agregar&rdquo; para comenzar.
                    </div>
                ) : (
                    blocks.map((block, index) => {
                        const isSelected = selectedIndex === index;
                        const meta = BLOCK_TYPE_META[block.type];

                        return (
                            <div
                                key={block.clientKey}
                                onClick={() => handleCardClick(index)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        onSelect(index);
                                    }
                                }}
                                className={`group rounded-xl border p-2.5 transition cursor-pointer outline-none ${
                                    isSelected
                                        ? "border-primary bg-brand-2/45 shadow-2xs"
                                        : "border-border bg-card hover:bg-brand-5/50"
                                } ${!block.isVisible ? "opacity-55" : ""}`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <div
                                            className={`flex size-7 shrink-0 items-center justify-center rounded-lg border ${
                                                isSelected
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-border bg-brand-5 text-foreground"
                                            }`}
                                        >
                                            <BlockTypeIcon type={block.type} className="size-3.5" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-foreground truncate">
                                                {meta.label}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground">
                                                Posición #{index + 1}
                                                {!block.isVisible ? " • Oculto" : ""}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="mt-2 flex items-center justify-end gap-0.5 border-t border-border/60 pt-1.5"
                                >
                                    {onFocusBlock && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onSelect(index);
                                                onFocusBlock(index);
                                            }}
                                            title="Ir al bloque en el lienzo"
                                            aria-label="Ir al bloque en el lienzo"
                                            className="mr-auto inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-medium text-muted-foreground hover:bg-brand-5 hover:text-foreground cursor-pointer"
                                        >
                                            <LocateFixed className="size-3" />
                                            <span>Ir</span>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        disabled={index === 0}
                                        onClick={() => onMove(index, "up")}
                                        title="Subir"
                                        aria-label="Subir bloque"
                                        className="rounded p-1 text-muted-foreground hover:bg-brand-5 hover:text-foreground disabled:opacity-30 cursor-pointer"
                                    >
                                        <ArrowUp className="size-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={index === blocks.length - 1}
                                        onClick={() => onMove(index, "down")}
                                        title="Bajar"
                                        aria-label="Bajar bloque"
                                        className="rounded p-1 text-muted-foreground hover:bg-brand-5 hover:text-foreground disabled:opacity-30 cursor-pointer"
                                    >
                                        <ArrowDown className="size-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onToggleVisibility(index)}
                                        title={block.isVisible ? "Ocultar" : "Mostrar"}
                                        aria-label={block.isVisible ? "Ocultar bloque" : "Mostrar bloque"}
                                        className="rounded p-1 text-muted-foreground hover:bg-brand-5 hover:text-foreground cursor-pointer"
                                    >
                                        {block.isVisible ? (
                                            <Eye className="size-3.5" />
                                        ) : (
                                            <EyeOff className="size-3.5" />
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDuplicate(index)}
                                        title="Duplicar"
                                        aria-label="Duplicar bloque"
                                        className="rounded p-1 text-muted-foreground hover:bg-brand-5 hover:text-foreground cursor-pointer"
                                    >
                                        <Copy className="size-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDelete(index)}
                                        title="Eliminar"
                                        aria-label="Eliminar bloque"
                                        className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                                    >
                                        <Trash2 className="size-3.5" />
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-lg max-h-[85dvh] flex flex-col bg-card">
                    <DialogHeader>
                        <DialogTitle>Agregar bloque</DialogTitle>
                        <DialogDescription>
                            Elige una sección para añadirla al final de tu diseño.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto py-1">
                        {ORDERED_BLOCK_TYPES.map((type) => {
                            const meta = BLOCK_TYPE_META[type];
                            return (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => {
                                        onAddBlock(type);
                                        setIsAddDialogOpen(false);
                                    }}
                                    className="flex items-start gap-3 rounded-xl border border-border bg-brand-5/35 p-3 text-left transition hover:border-primary hover:bg-brand-2/40 cursor-pointer"
                                >
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                        <BlockTypeIcon type={type} className="size-4 text-brand-1" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-foreground">
                                            {meta.label}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug">
                                            {meta.description}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

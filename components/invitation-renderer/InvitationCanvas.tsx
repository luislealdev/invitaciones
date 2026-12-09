"use client";

import { useRef } from "react";
import Image from "next/image";
import { Prisma } from "@prisma/client";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";

import "@/app/styles/citla-legacy.css";
import { IRenderableBlock, IRsvpGuest } from "@/interfaces";
import { BLOCK_TYPE_META } from "@/lib/templates/block-defaults";
import { DEFAULT_TIMEZONE } from "@/utils/format-date";
import { parseTheme } from "./block-parsers";
import { BlockRenderer } from "./BlockRenderer";

interface InvitationCanvasProps {
    blocks: IRenderableBlock[];
    theme?: Prisma.JsonValue | Prisma.InputJsonObject;
    timezone?: string;
    mode?: "preview" | "editor";
    rsvp?: IRsvpGuest;
    selectedBlockId?: number | null;
    selectedBlockIndex?: number | null;
    onSelectBlock?: (blockId: number) => void;
    onSelectBlockIndex?: (index: number) => void;
    onEditBlock?: (index: number) => void;
    onMoveBlock?: (index: number, direction: "up" | "down") => void;
    onToggleBlockVisibility?: (index: number) => void;
    onDeleteBlock?: (index: number) => void;
}

const getCanvasBackgroundClass = (preset?: string, paperTexture?: boolean): string => {
    if (paperTexture || preset === "citla") {
        return "bg-[#f1ede4] crumpled-paper-texture";
    }
    switch (preset) {
        case "invitta":
            return "bg-brand-5";
        case "editorial":
            return "bg-stone-50";
        case "midnight":
            return "bg-neutral-950";
        default:
            return "bg-brand-5";
    }
};

export function InvitationCanvas({
    blocks,
    theme,
    timezone = DEFAULT_TIMEZONE,
    mode = "preview",
    rsvp,
    selectedBlockId = null,
    selectedBlockIndex = null,
    onSelectBlock,
    onSelectBlockIndex,
    onEditBlock,
    onMoveBlock,
    onToggleBlockVisibility,
    onDeleteBlock,
}: InvitationCanvasProps) {
    const parsedTheme = parseTheme(theme);
    const lastTapRef = useRef<{ index: number; time: number } | null>(null);

    const handleCanvasBlockClick = (index: number, blockId?: number) => {
        const now = Date.now();
        const prev = lastTapRef.current;

        if (onSelectBlockIndex) {
            onSelectBlockIndex(index);
        } else if (blockId !== undefined && onSelectBlock) {
            onSelectBlock(blockId);
        }

        if (prev && prev.index === index && now - prev.time < 350) {
            lastTapRef.current = null;
            onEditBlock?.(index);
            return;
        }

        lastTapRef.current = { index, time: now };
    };

    const orderedBlocks = [...blocks]
        .sort((a, b) => a.position - b.position)
        .filter((block) => (mode === "preview" ? block.isVisible : true));

    const isPaperPreset = Boolean(parsedTheme.paperTexture || parsedTheme.preset === "citla");
    const canvasBgClass = getCanvasBackgroundClass(parsedTheme.preset, parsedTheme.paperTexture);

    return (
        <div
            className={`relative w-full min-h-full overflow-hidden flex flex-col items-center py-8 px-4 sm:px-6 ${canvasBgClass}`}
        >
            {isPaperPreset && (
                <>
                    <div className="absolute inset-0 paper-wrinkle-overlay opacity-60 mix-blend-overlay pointer-events-none" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full flex justify-center pointer-events-none z-0 overflow-hidden">
                        <Image
                            src="/img/up.png"
                            alt="Banderillas decorativas"
                            width={1400}
                            height={600}
                            className="w-full min-w-[520px] h-auto object-cover object-top mix-blend-multiply opacity-85"
                        />
                    </div>
                </>
            )}

            <div className="relative z-10 w-full max-w-md mx-auto flex flex-col items-center gap-8 pt-4 pb-8">
                {orderedBlocks.length === 0 ? (
                    <div className="w-full rounded-2xl border border-dashed border-neutral-300 bg-white/80 p-8 text-center text-xs text-neutral-500">
                        Esta plantilla aún no tiene bloques visibles configurados.
                    </div>
                ) : (
                    orderedBlocks.map((block, index) => {
                        const blockKey = block.id ?? `${block.type}-${block.position}-${index}`;
                        const isSelected =
                            mode === "editor" &&
                            ((selectedBlockIndex !== null && selectedBlockIndex === index) ||
                                (selectedBlockIndex === null &&
                                    block.id !== undefined &&
                                    selectedBlockId === block.id));

                        if (mode === "editor") {
                            return (
                                <div
                                    key={blockKey}
                                    data-editor-block-index={index}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handleCanvasBlockClick(index, block.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            if (onSelectBlockIndex) {
                                                onSelectBlockIndex(index);
                                            } else if (block.id !== undefined && onSelectBlock) {
                                                onSelectBlock(block.id);
                                            }
                                        }
                                    }}
                                    className={`relative w-full scroll-mt-40 lg:scroll-mt-6 rounded-2xl transition cursor-pointer outline-none ${
                                        isSelected
                                            ? "ring-2 ring-brand-1 ring-offset-2"
                                            : "hover:ring-1 hover:ring-neutral-400"
                                    } ${!block.isVisible ? "opacity-45" : ""}`}
                                >
                                    {!block.isVisible && !isSelected && (
                                        <span className="absolute top-2 right-2 z-20 inline-flex items-center gap-1 rounded-full bg-neutral-900/80 px-2 py-0.5 text-[10px] font-medium text-white">
                                            <EyeOff className="size-3" />
                                            Oculto
                                        </span>
                                    )}

                                    {isSelected && (
                                        <div
                                            onClick={(e) => e.stopPropagation()}
                                            className="absolute -top-3 right-2 z-30 flex items-center gap-1 rounded-lg border border-border bg-card px-1.5 py-1 shadow-md text-foreground"
                                        >
                                            <span className="px-1.5 text-[10px] font-semibold text-muted-foreground">
                                                {BLOCK_TYPE_META[block.type].label}
                                            </span>
                                            {onEditBlock && (
                                                <button
                                                    type="button"
                                                    onClick={() => onEditBlock(index)}
                                                    className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold bg-brand-2/70 hover:bg-brand-2 text-foreground cursor-pointer"
                                                    aria-label="Editar propiedades del bloque"
                                                    title="Editar propiedades"
                                                >
                                                    <Pencil className="size-3" />
                                                    <span>Editar</span>
                                                </button>
                                            )}
                                            {onMoveBlock && (
                                                <>
                                                    <button
                                                        type="button"
                                                        disabled={index === 0}
                                                        onClick={() => onMoveBlock(index, "up")}
                                                        className="rounded p-1 hover:bg-brand-5 disabled:opacity-35 cursor-pointer"
                                                        aria-label="Subir bloque"
                                                    >
                                                        <ArrowUp className="size-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={index === orderedBlocks.length - 1}
                                                        onClick={() => onMoveBlock(index, "down")}
                                                        className="rounded p-1 hover:bg-brand-5 disabled:opacity-35 cursor-pointer"
                                                        aria-label="Bajar bloque"
                                                    >
                                                        <ArrowDown className="size-3" />
                                                    </button>
                                                </>
                                            )}
                                            {onToggleBlockVisibility && (
                                                <button
                                                    type="button"
                                                    onClick={() => onToggleBlockVisibility(index)}
                                                    className="rounded p-1 hover:bg-brand-5 cursor-pointer"
                                                    aria-label={block.isVisible ? "Ocultar bloque" : "Mostrar bloque"}
                                                >
                                                    {block.isVisible ? (
                                                        <Eye className="size-3" />
                                                    ) : (
                                                        <EyeOff className="size-3" />
                                                    )}
                                                </button>
                                            )}
                                            {onDeleteBlock && (
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteBlock(index)}
                                                    className="rounded p-1 text-destructive hover:bg-destructive/10 cursor-pointer"
                                                    aria-label="Eliminar bloque"
                                                >
                                                    <Trash2 className="size-3" />
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    <BlockRenderer
                                        block={block}
                                        theme={parsedTheme}
                                        timezone={timezone}
                                    />
                                </div>
                            );
                        }

                        return (
                            <div key={blockKey} className="w-full">
                                <BlockRenderer
                                    block={block}
                                    theme={parsedTheme}
                                    timezone={timezone}
                                    rsvp={rsvp}
                                />
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}

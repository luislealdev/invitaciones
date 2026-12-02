"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BlockType, EventType, InvitationStatus, Prisma } from "@prisma/client";
import { toast } from "sonner";
import {
    ArrowLeft,
    Eye,
    Layers,
    Loader2,
    MessageSquareHeart,
    Monitor,
    Palette,
    Save,
    SlidersHorizontal,
    Smartphone,
    Tablet,
} from "lucide-react";

import { createUpdateInvitation } from "@/actions/invitation";
import { createUpdateTemplate } from "@/actions/template";
import { ITemplateTheme } from "@/interfaces";
import { createDefaultBlockContent } from "@/lib/templates/block-defaults";
import { INVITATION_STATUS_LABELS } from "@/lib/templates/event-labels";
import { DEFAULT_TIMEZONE } from "@/utils/format-date";
import { InvitationCanvas } from "@/components/invitation-renderer/InvitationCanvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BlockPropertiesForm } from "./BlockPropertiesForm";
import { BlocksSidebar } from "./BlocksSidebar";
import {
    EditableBlock,
    EditorInitialData,
    jsonValueToInputObject,
    themeToInputJsonObject,
} from "./editor-types";
import { GeneralSettingsForm } from "./GeneralSettingsForm";

interface CanvaEditorProps {
    initialData: EditorInitialData;
}

const normalizePositions = (items: EditableBlock[]): EditableBlock[] => {
    return items.map((item, idx) => ({
        ...item,
        position: idx,
    }));
};

const createClientKey = (prefix: string): string => {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

export function CanvaEditor({ initialData }: CanvaEditorProps) {
    const router = useRouter();

    const [recordId, setRecordId] = useState<number | undefined>(initialData.id);
    const [name, setName] = useState(initialData.name);
    const [slug, setSlug] = useState(initialData.slug);
    const [eventType, setEventType] = useState<EventType>(initialData.eventType);
    const [theme, setTheme] = useState<ITemplateTheme>(initialData.theme);
    const [blocks, setBlocks] = useState<EditableBlock[]>(() =>
        normalizePositions(initialData.blocks)
    );

    // Campos de invitación
    const [status, setStatus] = useState<InvitationStatus>(
        initialData.status ?? InvitationStatus.DRAFT
    );
    const [eventDate, setEventDate] = useState(initialData.eventDate ?? "");
    const [timezone, setTimezone] = useState(initialData.timezone || DEFAULT_TIMEZONE);
    const [soundtrack, setSoundtrack] = useState(initialData.soundtrack ?? "");

    // Campos de plantilla
    const [description, setDescription] = useState(initialData.description ?? "");
    const [previewUrl, setPreviewUrl] = useState(initialData.previewUrl ?? "");
    const [isActive, setIsActive] = useState(initialData.isActive ?? true);

    // Estado UI del editor
    const [selectedIndex, setSelectedIndex] = useState<number | null>(
        initialData.blocks.length > 0 ? 0 : null
    );
    const [viewport, setViewport] = useState<"mobile" | "tablet" | "desktop">("mobile");
    const [rightTab, setRightTab] = useState<"block" | "settings">("block");
    const [isSaving, setIsSaving] = useState(false);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [leftSheetOpen, setLeftSheetOpen] = useState(false);
    const [rightSheetOpen, setRightSheetOpen] = useState(false);
    const [mobileToolbarVisible, setMobileToolbarVisible] = useState(true);

    const canvasScrollRef = useRef<HTMLElement | null>(null);
    const lastWindowScrollYRef = useRef<number>(0);
    const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const selectedBlock =
        selectedIndex !== null && selectedIndex >= 0 && selectedIndex < blocks.length
            ? blocks[selectedIndex]
            : null;

    useEffect(() => {
        const handleWindowScroll = () => {
            if (window.innerWidth >= 1024) {
                setMobileToolbarVisible(true);
                return;
            }

            if (leftSheetOpen || rightSheetOpen || isPreviewOpen) {
                return;
            }

            const currentY = Math.max(0, window.scrollY);
            if (currentY <= 24) {
                setMobileToolbarVisible(true);
                lastWindowScrollYRef.current = currentY;
                return;
            }

            const delta = currentY - lastWindowScrollYRef.current;
            if (delta > 8 && currentY > 72) {
                setMobileToolbarVisible(false);
                lastWindowScrollYRef.current = currentY;
            } else if (delta < -8) {
                setMobileToolbarVisible(true);
                lastWindowScrollYRef.current = currentY;
            } else if (Math.abs(delta) > 4) {
                lastWindowScrollYRef.current = currentY;
            }
        };

        window.addEventListener("scroll", handleWindowScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleWindowScroll);
    }, [leftSheetOpen, rightSheetOpen, isPreviewOpen]);

    useEffect(() => {
        return () => {
            if (scrollTimeoutRef.current) {
                clearTimeout(scrollTimeoutRef.current);
            }
        };
    }, []);

    const scrollToBlock = useCallback((index: number) => {
        const container = canvasScrollRef.current;
        if (!container) return;

        const target = container.querySelector<HTMLElement>(
            `[data-editor-block-index="${index}"]`
        );
        if (!target) return;

        if (window.innerWidth >= 1024) {
            const containerRect = container.getBoundingClientRect();
            const targetRect = target.getBoundingClientRect();
            const offsetTop = targetRect.top - containerRect.top + container.scrollTop;
            const centeredTop = Math.max(
                0,
                offsetTop - (container.clientHeight - targetRect.height) / 2
            );
            container.scrollTo({ top: centeredTop, behavior: "smooth" });
            return;
        }

        target.scrollIntoView({ behavior: "smooth", block: "center" });
    }, []);

    const markDirty = () => {
        if (!hasUnsavedChanges) setHasUnsavedChanges(true);
    };

    const handleSelectBlock = (index: number) => {
        setSelectedIndex(index);
        setRightTab("block");
    };

    const handleFocusBlockFromSidebar = (index: number) => {
        handleSelectBlock(index);

        if (leftSheetOpen) {
            setLeftSheetOpen(false);
            if (scrollTimeoutRef.current) {
                clearTimeout(scrollTimeoutRef.current);
            }
            scrollTimeoutRef.current = setTimeout(() => {
                scrollToBlock(index);
            }, 240);
            return;
        }

        scrollToBlock(index);
    };

    const handleEditBlockFromCanvas = (index: number) => {
        handleSelectBlock(index);
        if (typeof window !== "undefined" && window.innerWidth < 1024) {
            setRightSheetOpen(true);
        }
    };

    const handleMoveBlock = (index: number, direction: "up" | "down") => {
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= blocks.length) return;

        const next = [...blocks];
        const [moved] = next.splice(index, 1);
        next.splice(targetIndex, 0, moved);
        setBlocks(normalizePositions(next));
        setSelectedIndex(targetIndex);
        markDirty();
    };

    const handleToggleVisibility = (index: number) => {
        setBlocks((prev) =>
            prev.map((block, idx) =>
                idx === index ? { ...block, isVisible: !block.isVisible } : block
            )
        );
        markDirty();
    };

    const handleDuplicateBlock = (index: number) => {
        const source = blocks[index];
        if (!source) return;

        const copy: EditableBlock = {
            clientKey: createClientKey(source.type),
            type: source.type,
            variant: source.variant,
            position: index + 1,
            content: jsonValueToInputObject(source.content),
            styles: jsonValueToInputObject(source.styles),
            isVisible: source.isVisible,
        };

        const next = [...blocks];
        next.splice(index + 1, 0, copy);
        setBlocks(normalizePositions(next));
        setSelectedIndex(index + 1);
        setRightTab("block");
        markDirty();
    };

    const handleDeleteBlock = (index: number) => {
        const next = normalizePositions(blocks.filter((_, idx) => idx !== index));
        setBlocks(next);
        if (next.length === 0) {
            setSelectedIndex(null);
        } else if (selectedIndex !== null) {
            if (selectedIndex === index) {
                setSelectedIndex(Math.min(index, next.length - 1));
            } else if (selectedIndex > index) {
                setSelectedIndex(selectedIndex - 1);
            }
        }
        markDirty();
    };

    const handleAddBlock = (type: BlockType) => {
        const newBlock: EditableBlock = {
            clientKey: createClientKey(type),
            type,
            variant: "default",
            position: blocks.length,
            content: createDefaultBlockContent(type),
            styles: {},
            isVisible: true,
        };

        const next = normalizePositions([...blocks, newBlock]);
        setBlocks(next);
        setSelectedIndex(next.length - 1);
        setRightTab("block");
        setLeftSheetOpen(false);
        markDirty();
    };

    const handleUpdateBlockContent = (nextContent: Prisma.InputJsonObject) => {
        if (selectedIndex === null) return;
        setBlocks((prev) =>
            prev.map((block, idx) =>
                idx === selectedIndex ? { ...block, content: nextContent } : block
            )
        );
        markDirty();
    };

    const handleFieldChange = (
        field: string,
        value: string | boolean | EventType | InvitationStatus
    ) => {
        if (field === "name" && typeof value === "string") setName(value);
        if (field === "slug" && typeof value === "string") setSlug(value);
        if (field === "eventType") setEventType(value as EventType);
        if (field === "status") setStatus(value as InvitationStatus);
        if (field === "eventDate" && typeof value === "string") setEventDate(value);
        if (field === "timezone" && typeof value === "string") setTimezone(value);
        if (field === "soundtrack" && typeof value === "string") setSoundtrack(value);
        if (field === "description" && typeof value === "string") setDescription(value);
        if (field === "previewUrl" && typeof value === "string") setPreviewUrl(value);
        if (field === "isActive" && typeof value === "boolean") setIsActive(value);
        markDirty();
    };

    const handleThemeChange = (nextTheme: ITemplateTheme) => {
        setTheme(nextTheme);
        markDirty();
    };

    const handleSave = async () => {
        if (isSaving) return;
        const cleanName = name.trim();
        if (!cleanName) {
            toast.error("El nombre no puede estar vacío");
            return;
        }

        setIsSaving(true);
        try {
            const normalizedBlocks = normalizePositions(blocks).map((block) => ({
                ...(block.id !== undefined ? { id: block.id } : {}),
                type: block.type,
                variant: block.variant,
                position: block.position,
                content: block.content,
                styles: block.styles,
                isVisible: block.isVisible,
            }));

            const serializedTheme = themeToInputJsonObject(theme);

            if (initialData.mode === "invitation") {
                const res = await createUpdateInvitation({
                    id: recordId,
                    templateId: initialData.templateId,
                    name: cleanName,
                    slug: slug.trim() || undefined,
                    eventType,
                    eventDate: eventDate ? eventDate : null,
                    timezone,
                    soundtrack: soundtrack.trim() || null,
                    theme: serializedTheme,
                    status,
                    blocks: normalizedBlocks,
                });

                if (!res.ok || !res.data) {
                    toast.error(res.message || "No se pudo guardar la invitación");
                    return;
                }

                setSlug(res.data.slug);
                setBlocks(
                    res.data.blocks.map((block) => ({
                        clientKey: `db-${block.id}`,
                        id: block.id,
                        type: block.type,
                        variant: block.variant,
                        position: block.position,
                        content: jsonValueToInputObject(block.content),
                        styles: jsonValueToInputObject(block.styles),
                        isVisible: block.isVisible,
                    }))
                );
                setHasUnsavedChanges(false);
                toast.success(res.message);
                return;
            }

            const res = await createUpdateTemplate({
                ...(recordId !== undefined ? { id: recordId } : {}),
                name: cleanName,
                slug: slug.trim() || undefined,
                description: description.trim() || null,
                previewUrl: previewUrl.trim() || null,
                eventType,
                theme: serializedTheme,
                isActive,
                blocks: normalizedBlocks,
            });

            if (!res.ok || !res.data) {
                toast.error(res.message || "No se pudo guardar la plantilla");
                return;
            }

            setSlug(res.data.slug);
            setBlocks(
                res.data.blocks.map((block) => ({
                    clientKey: `db-${block.id}`,
                    id: block.id,
                    type: block.type,
                    variant: block.variant,
                    position: block.position,
                    content: jsonValueToInputObject(block.content),
                    styles: jsonValueToInputObject(block.styles),
                    isVisible: block.isVisible,
                }))
            );
            setHasUnsavedChanges(false);
            toast.success(res.message);

            if (recordId === undefined) {
                setRecordId(res.data.id);
                router.push(`/templates/${res.data.id}/edit`);
            }
        } catch {
            toast.error("Ocurrió un error al guardar los cambios");
        } finally {
            setIsSaving(false);
        }
    };

    const backHref =
        initialData.mode === "invitation" ? "/invitations" : "/templates";

    const viewportMaxWidthClass =
        viewport === "mobile"
            ? "max-w-[390px]"
            : viewport === "tablet"
              ? "max-w-[640px]"
              : "max-w-3xl";

    const canvasBlocks = blocks.map((block) => ({
        id: block.id,
        type: block.type,
        variant: block.variant,
        position: block.position,
        content: block.content,
        styles: block.styles,
        isVisible: block.isVisible,
    }));

    const serializedThemeForCanvas = themeToInputJsonObject(theme);

    const renderRightPanel = () => (
        <Tabs
            value={rightTab}
            onValueChange={(value) => {
                if (value === "block" || value === "settings") {
                    setRightTab(value);
                }
            }}
            className="flex h-full min-h-0 flex-col bg-card overflow-hidden"
        >
            <div className="border-b border-border px-3 py-2.5 shrink-0">
                <TabsList className="grid w-full grid-cols-2 bg-brand-5 h-9">
                    <TabsTrigger value="block" className="gap-1.5 text-xs">
                        <SlidersHorizontal className="size-3.5" />
                        <span>Bloque</span>
                    </TabsTrigger>
                    <TabsTrigger value="settings" className="gap-1.5 text-xs">
                        <Palette className="size-3.5" />
                        <span>Tema y Evento</span>
                    </TabsTrigger>
                </TabsList>
            </div>

            <TabsContent value="block" className="min-h-0 flex-1 overflow-y-auto overscroll-contain m-0">
                <BlockPropertiesForm
                    block={selectedBlock}
                    onUpdateContent={handleUpdateBlockContent}
                    onToggleVisibility={() => {
                        if (selectedIndex !== null) handleToggleVisibility(selectedIndex);
                    }}
                    onDuplicate={() => {
                        if (selectedIndex !== null) handleDuplicateBlock(selectedIndex);
                    }}
                    onDelete={() => {
                        if (selectedIndex !== null) handleDeleteBlock(selectedIndex);
                    }}
                />
            </TabsContent>

            <TabsContent value="settings" className="min-h-0 flex-1 overflow-y-auto overscroll-contain m-0">
                <GeneralSettingsForm
                    mode={initialData.mode}
                    name={name}
                    slug={slug}
                    eventType={eventType}
                    theme={theme}
                    status={status}
                    eventDate={eventDate}
                    timezone={timezone}
                    soundtrack={soundtrack}
                    description={description}
                    previewUrl={previewUrl}
                    isActive={isActive}
                    onChangeField={handleFieldChange}
                    onChangeTheme={handleThemeChange}
                />
            </TabsContent>
        </Tabs>
    );

    return (
        <div className="flex flex-1 flex-col min-h-0 lg:overflow-hidden bg-background">
            {/* Barra superior sticky auto-ocultable en móvil */}
            <div
                className={`sticky top-14 sm:top-16 z-20 lg:static lg:z-auto shrink-0 transition-all duration-200 ease-out will-change-transform ${
                    mobileToolbarVisible
                        ? "translate-y-0 opacity-100"
                        : "-translate-y-full opacity-0 pointer-events-none lg:translate-y-0 lg:opacity-100 lg:pointer-events-auto"
                }`}
            >
                {/* Toolbar superior */}
                <div className="border-b border-border bg-card/95 backdrop-blur-md px-3 py-2.5 sm:px-6">
                <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Button
                            render={<Link href={backHref} />}
                            variant="outline"
                            size="sm"
                            className="gap-1.5 shrink-0"
                        >
                            <ArrowLeft className="size-3.5" />
                            <span className="hidden sm:inline">Volver</span>
                        </Button>

                        <Input
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                markDirty();
                            }}
                            aria-label="Nombre del diseño"
                            className="h-8 max-w-xs min-w-[120px] flex-1 font-semibold text-xs sm:text-sm bg-brand-5/40"
                        />

                        {initialData.mode === "invitation" ? (
                            <Badge
                                variant="secondary"
                                className="hidden sm:inline-flex bg-brand-2 text-foreground shrink-0"
                            >
                                {INVITATION_STATUS_LABELS[status]}
                            </Badge>
                        ) : (
                            <Badge
                                variant="secondary"
                                className="hidden sm:inline-flex bg-brand-2 text-foreground shrink-0"
                            >
                                Plantilla
                            </Badge>
                        )}

                        {hasUnsavedChanges && (
                            <Badge variant="outline" className="hidden md:inline-flex text-[11px] shrink-0">
                                Sin guardar
                            </Badge>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <div className="hidden md:inline-flex items-center rounded-lg border border-border bg-brand-5/50 p-0.5 gap-0.5">
                            <button
                                type="button"
                                onClick={() => setViewport("mobile")}
                                title="Vista móvil"
                                aria-label="Vista móvil"
                                className={`rounded-md p-1.5 cursor-pointer transition ${
                                    viewport === "mobile"
                                        ? "bg-primary text-primary-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                <Smartphone className="size-3.5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewport("tablet")}
                                title="Vista tablet"
                                aria-label="Vista tablet"
                                className={`rounded-md p-1.5 cursor-pointer transition ${
                                    viewport === "tablet"
                                        ? "bg-primary text-primary-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                <Tablet className="size-3.5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewport("desktop")}
                                title="Vista escritorio"
                                aria-label="Vista escritorio"
                                className={`rounded-md p-1.5 cursor-pointer transition ${
                                    viewport === "desktop"
                                        ? "bg-primary text-primary-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                <Monitor className="size-3.5" />
                            </button>
                        </div>

                        {initialData.mode === "invitation" && recordId !== undefined && (
                            <Button
                                render={<Link href={`/invitations/${recordId}/messages`} />}
                                variant="outline"
                                size="sm"
                                className="gap-1.5 cursor-pointer"
                            >
                                <MessageSquareHeart className="size-3.5" />
                                <span className="hidden sm:inline">Buzón</span>
                            </Button>
                        )}

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsPreviewOpen(true)}
                            className="gap-1.5 cursor-pointer"
                        >
                            <Eye className="size-3.5" />
                            <span className="hidden sm:inline">Vista previa</span>
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            disabled={isSaving}
                            onClick={handleSave}
                            className="gap-1.5 cursor-pointer"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 className="size-3.5 animate-spin" />
                                    <span>Guardando...</span>
                                </>
                            ) : (
                                <>
                                    <Save className="size-3.5 text-brand-1" />
                                    <span>Guardar</span>
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </div>

                {/* Sub-barra móvil/tablet para abrir paneles */}
                <div className="flex lg:hidden items-center justify-between gap-2 border-b border-border bg-brand-5/95 backdrop-blur-md px-3 py-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLeftSheetOpen(true)}
                        className="flex-1 gap-1.5 bg-card cursor-pointer"
                    >
                        <Layers className="size-3.5" />
                        <span>Bloques ({blocks.length})</span>
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRightSheetOpen(true)}
                        className="flex-1 gap-1.5 bg-card cursor-pointer"
                    >
                        <SlidersHorizontal className="size-3.5" />
                        <span>Propiedades</span>
                    </Button>
                </div>
            </div>

            {/* Área de trabajo 3 columnas (Desktop) */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[276px_1fr_328px] xl:grid-cols-[292px_1fr_360px] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
                {/* Panel izquierdo Desktop */}
                <aside className="hidden lg:flex lg:h-full flex-col border-r border-border min-h-0 overflow-hidden">
                    <BlocksSidebar
                        blocks={blocks}
                        selectedIndex={selectedIndex}
                        onSelect={handleSelectBlock}
                        onFocusBlock={handleFocusBlockFromSidebar}
                        onMove={handleMoveBlock}
                        onToggleVisibility={handleToggleVisibility}
                        onDuplicate={handleDuplicateBlock}
                        onDelete={handleDeleteBlock}
                        onAddBlock={handleAddBlock}
                    />
                </aside>

                {/* Lienzo central */}
                <main
                    ref={canvasScrollRef}
                    className="min-h-0 lg:h-full lg:overflow-y-auto lg:overscroll-contain bg-brand-4/35 p-3 sm:p-6 flex justify-center items-start"
                >
                    <div
                        className={`w-full overflow-hidden rounded-3xl border border-border bg-white shadow-xl transition-all duration-300 ${viewportMaxWidthClass}`}
                    >
                        <InvitationCanvas
                            blocks={canvasBlocks}
                            theme={serializedThemeForCanvas}
                            timezone={timezone}
                            mode="editor"
                            selectedBlockIndex={selectedIndex}
                            onSelectBlockIndex={handleSelectBlock}
                            onEditBlock={handleEditBlockFromCanvas}
                            onMoveBlock={handleMoveBlock}
                            onToggleBlockVisibility={handleToggleVisibility}
                            onDeleteBlock={handleDeleteBlock}
                        />
                    </div>
                </main>

                {/* Panel derecho Desktop */}
                <aside className="hidden lg:flex lg:h-full flex-col border-l border-border min-h-0 overflow-hidden">
                    {renderRightPanel()}
                </aside>
            </div>

            {/* Sheet Izquierdo Móvil */}
            <Sheet open={leftSheetOpen} onOpenChange={setLeftSheetOpen}>
                <SheetContent side="left" className="w-[300px] sm:w-[340px] p-0 flex flex-col">
                    <SheetHeader className="sr-only">
                        <SheetTitle>Capas y bloques</SheetTitle>
                        <SheetDescription>Administra las secciones del diseño</SheetDescription>
                    </SheetHeader>
                    <BlocksSidebar
                        blocks={blocks}
                        selectedIndex={selectedIndex}
                        onSelect={handleSelectBlock}
                        onFocusBlock={handleFocusBlockFromSidebar}
                        onMove={handleMoveBlock}
                        onToggleVisibility={handleToggleVisibility}
                        onDuplicate={handleDuplicateBlock}
                        onDelete={handleDeleteBlock}
                        onAddBlock={handleAddBlock}
                    />
                </SheetContent>
            </Sheet>

            {/* Sheet Derecho Móvil */}
            <Sheet open={rightSheetOpen} onOpenChange={setRightSheetOpen}>
                <SheetContent side="right" className="w-[310px] sm:w-[380px] p-0 flex flex-col">
                    <SheetHeader className="sr-only">
                        <SheetTitle>Propiedades y tema</SheetTitle>
                        <SheetDescription>Edita el bloque seleccionado o el tema</SheetDescription>
                    </SheetHeader>
                    {renderRightPanel()}
                </SheetContent>
            </Sheet>

            {/* Modal Vista Previa Limpia */}
            <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                <DialogContent className="w-[calc(100%-1rem)] sm:w-full sm:max-w-4xl h-[90dvh] flex flex-col gap-0 p-0 overflow-hidden bg-card">
                    <DialogHeader className="px-4 sm:px-6 py-3.5 border-b border-border bg-brand-5/50 shrink-0 pr-12">
                        <DialogTitle className="text-base font-bold truncate">
                            Vista previa: {name}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Así verán tus invitados el diseño con los bloques visibles actuales.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto bg-brand-4/40 p-2 sm:p-6 flex justify-center items-start">
                        <div
                            className={`w-full overflow-hidden rounded-2xl border border-border bg-white shadow-xl ${viewportMaxWidthClass}`}
                        >
                            <InvitationCanvas
                                blocks={canvasBlocks}
                                theme={serializedThemeForCanvas}
                                timezone={timezone}
                                mode="preview"
                            />
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

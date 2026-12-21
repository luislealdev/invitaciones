"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Role } from "@prisma/client";
import { toast } from "sonner";
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Layers,
    Link2,
    Loader2,
    Pencil,
    Plus,
    Search,
    Wand2,
} from "lucide-react";

import { seedCitlaTemplate } from "@/actions/template";
import { ITemplateExtended, PaginatedComponentProps } from "@/interfaces";
import { CITLA_TEMPLATE_SLUG } from "@/lib/templates/citla-preset";
import { EVENT_TYPE_LABELS, EVENT_TYPE_OPTIONS } from "@/lib/templates/event-labels";
import { updateURL } from "@/utils/update-url";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/saas/BrandLogo";
import { FilterTransitionBar } from "@/components/saas/Loaders";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { TemplatePreviewModal } from "./TemplatePreviewModal";
import { UseTemplateDialog } from "./UseTemplateDialog";

interface TemplatesCatalogProps extends PaginatedComponentProps<ITemplateExtended> {
    eventType?: string;
    userRole?: string;
}

export function TemplatesCatalog({
    data,
    total,
    totalPages,
    page = 1,
    take = 12,
    search = "",
    eventType = "ALL",
    userRole,
}: TemplatesCatalogProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [searchTerm, setSearchTerm] = useState(search);
    const [isPending, startTransition] = useTransition();
    const [previewTemplate, setPreviewTemplate] = useState<ITemplateExtended | null>(null);
    const [selectedTemplate, setSelectedTemplate] = useState<ITemplateExtended | null>(null);
    const [isSeeding, setIsSeeding] = useState(false);

    const isAdmin = userRole === Role.ADMIN;
    const hasCitlaTemplate = data.some((template) => template.slug === CITLA_TEMPLATE_SLUG);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(() => {
            updateURL({
                router,
                pathname,
                searchParams,
                newParams: {
                    search: searchTerm,
                    page: 1,
                },
                defaultTake: take,
            });
        });
    };

    const handleEventTypeChange = (value: string) => {
        startTransition(() => {
            updateURL({
                router,
                pathname,
                searchParams,
                newParams: {
                    eventType: value,
                    page: 1,
                },
                defaultTake: take,
            });
        });
    };

    const handlePageChange = (nextPage: number) => {
        startTransition(() => {
            updateURL({
                router,
                pathname,
                searchParams,
                newParams: { page: nextPage },
                defaultTake: take,
            });
        });
    };

    const handleSeedCitla = async () => {
        if (isSeeding) return;
        setIsSeeding(true);
        try {
            const res = await seedCitlaTemplate();
            if (!res.ok) {
                toast.error(res.message);
                return;
            }
            toast.success(res.message);
        } catch {
            toast.error("No se pudo cargar la plantilla inicial");
        } finally {
            setIsSeeding(false);
        }
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
            {/* Hero / Encabezado */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-brand-5/70 p-4 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-2 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                        <Link2 className="size-3" />
                        <span>Catálogo de Plantillas</span>
                    </div>
                    <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-foreground">
                        Elige el diseño de tu invitación
                    </h1>
                    <p className="text-sm text-muted-foreground max-w-2xl">
                        Previsualiza cada plantilla en formato móvil o escritorio antes de crear tu invitación y abrir el estudio de edición.
                    </p>
                </div>

                {isAdmin && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                        {!hasCitlaTemplate && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleSeedCitla}
                                disabled={isSeeding}
                                className="w-full sm:w-auto justify-center gap-2 cursor-pointer bg-card"
                            >
                                {isSeeding ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" />
                                        <span>Cargando plantilla...</span>
                                    </>
                                ) : (
                                    <>
                                        <Wand2 className="size-4" />
                                        <span>Cargar plantilla inicial (Citla)</span>
                                    </>
                                )}
                            </Button>
                        )}
                        <Button
                            render={<Link href="/templates/new" />}
                            className="w-full sm:w-auto justify-center gap-1.5 cursor-pointer"
                        >
                            <Plus className="size-4 text-brand-1" />
                            <span>Nueva plantilla</span>
                        </Button>
                    </div>
                )}
            </div>

            {/* Barra de filtros */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <form
                    onSubmit={handleSearchSubmit}
                    className="flex w-full sm:max-w-md items-center gap-2"
                >
                    <div className="relative flex-1 min-w-0">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar plantilla por nombre o descripción..."
                            className="pl-9 h-9 bg-card"
                        />
                    </div>
                    <Button type="submit" variant="secondary" size="sm" className="h-9 px-3 shrink-0 cursor-pointer">
                        Buscar
                    </Button>
                </form>

                <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-3">
                    <Select
                        value={eventType || "ALL"}
                        items={{ ALL: "Todos los eventos", ...EVENT_TYPE_LABELS }}
                        onValueChange={(value) => {
                            if (value !== null) {
                                handleEventTypeChange(String(value));
                            }
                        }}
                    >
                        <SelectTrigger className="flex-1 sm:flex-none sm:w-52 min-w-0 h-9 bg-card">
                            <SelectValue placeholder="Tipo de evento" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Todos los eventos</SelectItem>
                            {EVENT_TYPE_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {total} {total === 1 ? "plantilla" : "plantillas"}
                    </span>
                </div>
            </div>

            <FilterTransitionBar isPending={isPending} label="Actualizando plantillas…" />

            {/* Estado vacío o Grid */}
            <div className={`transition-opacity ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
            {data.length === 0 ? (
                <Card className="border-dashed bg-card/80 py-12 text-center">
                    <CardContent className="flex flex-col items-center justify-center space-y-3">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-3 text-foreground">
                            <Link2 className="size-6" />
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-base font-semibold text-foreground">
                                {search || (eventType && eventType !== "ALL")
                                    ? "No encontramos plantillas con esos filtros"
                                    : "Aún no hay plantillas disponibles"}
                            </h2>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                {search || (eventType && eventType !== "ALL")
                                    ? "Prueba limpiar tu búsqueda o seleccionar otro tipo de evento."
                                    : isAdmin
                                        ? "Carga la plantilla base de Citla para habilitar el catálogo inmediatamente."
                                        : "Un administrador debe habilitar las plantillas iniciales."}
                            </p>
                        </div>

                        {isAdmin && !hasCitlaTemplate && (
                            <Button
                                type="button"
                                onClick={handleSeedCitla}
                                disabled={isSeeding}
                                className="gap-2 cursor-pointer mt-2"
                            >
                                {isSeeding ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Wand2 className="size-4 text-brand-1" />
                                )}
                                <span>Cargar plantilla inicial (Citla)</span>
                            </Button>
                        )}
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {data.map((template) => (
                        <Card
                            key={template.id}
                            className="flex flex-col justify-between overflow-hidden border border-border bg-card transition hover:shadow-md"
                        >
                            <div className="relative aspect-[16/10] w-full overflow-hidden bg-brand-5 border-b border-border">
                                {template.previewUrl ? (
                                    <Image
                                        src={template.previewUrl}
                                        alt={template.name}
                                        width={640}
                                        height={400}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                        <BrandLogo size={48} className="size-12 opacity-85" />
                                    </div>
                                )}

                                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                                    <Badge className="bg-card/90 text-foreground border border-border backdrop-blur-xs">
                                        {EVENT_TYPE_LABELS[template.eventType]}
                                    </Badge>
                                </div>

                                <div className="absolute bottom-3 right-3">
                                    <Badge
                                        variant="secondary"
                                        className="bg-primary/90 text-primary-foreground gap-1"
                                    >
                                        <Layers className="size-3" />
                                        <span>{template.blocks.length} bloques</span>
                                    </Badge>
                                </div>
                            </div>

                            <CardHeader className="pb-2">
                                <CardTitle className="text-base font-bold line-clamp-1">
                                    {template.name}
                                </CardTitle>
                                <CardDescription className="text-xs line-clamp-2 min-h-[2.25rem]">
                                    {template.description || "Plantilla lista para personalizar."}
                                </CardDescription>
                            </CardHeader>

                            <CardFooter className="flex flex-wrap gap-2 pt-3 bg-brand-5/35">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPreviewTemplate(template)}
                                    className="flex-1 min-w-[110px] gap-1.5 cursor-pointer"
                                >
                                    <Eye className="size-3.5 shrink-0" />
                                    <span>Previsualizar</span>
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => setSelectedTemplate(template)}
                                    className="flex-1 min-w-[110px] gap-1.5 cursor-pointer"
                                >
                                    <Link2 className="size-3.5 shrink-0 text-brand-1" />
                                    <span>Usar plantilla</span>
                                </Button>
                                {isAdmin && (
                                    <Button
                                        render={<Link href={`/templates/${template.id}/edit`} />}
                                        variant="secondary"
                                        size="icon-sm"
                                        title="Editar plantilla base"
                                        aria-label="Editar plantilla base"
                                        className="shrink-0 cursor-pointer"
                                    >
                                        <Pencil className="size-3.5" />
                                    </Button>
                                )}
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <span className="text-xs text-muted-foreground">
                        Página {page} de {totalPages}
                    </span>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={page <= 1 || isPending}
                            onClick={() => handlePageChange(page - 1)}
                            className="gap-1 cursor-pointer"
                        >
                            <ChevronLeft className="size-3.5" />
                            <span>Anterior</span>
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={page >= totalPages || isPending}
                            onClick={() => handlePageChange(page + 1)}
                            className="gap-1 cursor-pointer"
                        >
                            <span>Siguiente</span>
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            )}

            <TemplatePreviewModal
                template={previewTemplate}
                onClose={() => setPreviewTemplate(null)}
                onSelectTemplate={(template) => setSelectedTemplate(template)}
            />

            <UseTemplateDialog
                template={selectedTemplate}
                onClose={() => setSelectedTemplate(null)}
            />
        </div>
    );
}

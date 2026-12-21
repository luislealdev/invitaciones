"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { InvitationStatus } from "@prisma/client";
import { toast } from "sonner";
import {
    Archive,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Eye,
    FolderHeart,
    Loader2,
    MessageSquare,
    Monitor,
    Pencil,
    Plus,
    Search,
    Smartphone,
    Users,
} from "lucide-react";

import { deleteInvitation } from "@/actions/invitation";
import { IInvitationExtended, PaginatedComponentProps } from "@/interfaces";
import {
    EVENT_TYPE_LABELS,
    INVITATION_STATUS_LABELS,
} from "@/lib/templates/event-labels";
import { formatDate } from "@/utils/format-date";
import { updateURL } from "@/utils/update-url";
import { InvitationCanvas } from "@/components/invitation-renderer/InvitationCanvas";
import { FilterTransitionBar } from "@/components/saas/Loaders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface InvitationsListProps extends PaginatedComponentProps<IInvitationExtended> {
    status?: string;
}

export function InvitationsList({
    data,
    total,
    totalPages,
    page = 1,
    take = 12,
    search = "",
    status = "ALL",
}: InvitationsListProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [searchTerm, setSearchTerm] = useState(search);
    const [isPending, startTransition] = useTransition();
    const [previewInvitation, setPreviewInvitation] = useState<IInvitationExtended | null>(
        null
    );
    const [previewViewport, setPreviewViewport] = useState<"mobile" | "desktop">("mobile");
    const [archiveTarget, setArchiveTarget] = useState<IInvitationExtended | null>(null);
    const [isArchiving, setIsArchiving] = useState(false);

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

    const handleStatusChange = (value: string) => {
        startTransition(() => {
            updateURL({
                router,
                pathname,
                searchParams,
                newParams: {
                    status: value,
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

    const handleConfirmArchive = async () => {
        if (!archiveTarget || isArchiving) return;
        setIsArchiving(true);
        try {
            const res = await deleteInvitation(archiveTarget.id);
            if (!res.ok) {
                toast.error(res.message);
                return;
            }
            toast.success(res.message);
            setArchiveTarget(null);
        } catch {
            toast.error("No se pudo archivar la invitación");
        } finally {
            setIsArchiving(false);
        }
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
            {/* Encabezado */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-brand-5/70 p-4 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-2 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                        <FolderHeart className="size-3" />
                        <span>Mis Invitaciones</span>
                    </div>
                    <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-foreground">
                        Administra tus eventos
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Abre el editor para personalizar tus bloques, previsualiza el resultado o archiva invitaciones anteriores.
                    </p>
                </div>

                <Button
                    render={<Link href="/templates" />}
                    className="w-full sm:w-auto justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                    <Plus className="size-4 text-brand-1" />
                    <span>Nueva invitación</span>
                </Button>
            </div>

            {/* Filtros */}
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
                            placeholder="Buscar por nombre o slug..."
                            className="pl-9 h-9 bg-card"
                        />
                    </div>
                    <Button type="submit" variant="secondary" size="sm" className="h-9 px-3 shrink-0 cursor-pointer">
                        Buscar
                    </Button>
                </form>

                <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-3">
                    <Select
                        value={status || "ALL"}
                        items={{ ALL: "Todos los estados", ...INVITATION_STATUS_LABELS }}
                        onValueChange={(value) => {
                            if (value !== null) {
                                handleStatusChange(String(value));
                            }
                        }}
                    >
                        <SelectTrigger className="flex-1 sm:flex-none sm:w-44 min-w-0 h-9 bg-card">
                            <SelectValue placeholder="Estado" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Todos los estados</SelectItem>
                            <SelectItem value={InvitationStatus.DRAFT}>
                                {INVITATION_STATUS_LABELS.DRAFT}
                            </SelectItem>
                            <SelectItem value={InvitationStatus.PUBLISHED}>
                                {INVITATION_STATUS_LABELS.PUBLISHED}
                            </SelectItem>
                        </SelectContent>
                    </Select>

                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {total} {total === 1 ? "invitación" : "invitaciones"}
                    </span>
                </div>
            </div>

            <FilterTransitionBar isPending={isPending} label="Actualizando invitaciones…" />

            {/* Lista / Estado vacío */}
            <div className={`transition-opacity ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
            {data.length === 0 ? (
                <Card className="border-dashed bg-card/80 py-12 text-center">
                    <CardContent className="flex flex-col items-center justify-center space-y-3">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-3 text-foreground">
                            <FolderHeart className="size-6" />
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-base font-semibold text-foreground">
                                {search || (status && status !== "ALL")
                                    ? "No hay invitaciones con esos filtros"
                                    : "Todavía no has creado ninguna invitación"}
                            </h2>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                Elige una plantilla del catálogo para generar tu primera invitación en segundos.
                            </p>
                        </div>
                        <Button
                            render={<Link href="/templates" />}
                            className="gap-1.5 cursor-pointer mt-1"
                        >
                            <Plus className="size-4 text-brand-1" />
                            <span>Explorar plantillas</span>
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {data.map((invitation) => (
                        <Card
                            key={invitation.id}
                            className="flex flex-col justify-between border border-border bg-card transition hover:shadow-md"
                        >
                            <CardHeader className="pb-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Badge
                                        variant={
                                            invitation.status === InvitationStatus.PUBLISHED
                                                ? "default"
                                                : "secondary"
                                        }
                                        className={
                                            invitation.status === InvitationStatus.PUBLISHED
                                                ? "bg-brand-2 text-foreground border border-border"
                                                : "bg-brand-5 text-muted-foreground border border-border"
                                        }
                                    >
                                        {INVITATION_STATUS_LABELS[invitation.status]}
                                    </Badge>
                                    <Badge variant="outline" className="text-[11px]">
                                        {EVENT_TYPE_LABELS[invitation.eventType]}
                                    </Badge>
                                </div>
                                <CardTitle className="text-base font-bold pt-2 line-clamp-1">
                                    {invitation.name}
                                </CardTitle>
                                <CardDescription className="text-xs truncate">
                                    {invitation.status === InvitationStatus.PUBLISHED ? (
                                        <Link
                                            href={`/${invitation.slug}`}
                                            target="_blank"
                                            className="underline-offset-2 hover:text-foreground hover:underline"
                                            title="Abrir invitación pública"
                                        >
                                            /{invitation.slug}
                                        </Link>
                                    ) : (
                                        `/${invitation.slug}`
                                    )}
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="space-y-2 text-xs text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                    <Calendar className="size-3.5" />
                                    <span>
                                        Fecha del evento:{" "}
                                        <strong className="font-medium text-foreground">
                                            {formatDate(invitation.eventDate, invitation.timezone)}
                                        </strong>
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                                    <span>{invitation.blocks.length} bloques</span>
                                    <span>
                                        {invitation._count?.messages ?? 0} mensajes •{" "}
                                        {invitation._count?.attendances ?? 0} RSVP
                                    </span>
                                </div>
                            </CardContent>

                            <CardFooter className="flex flex-wrap items-center gap-2 pt-3 bg-brand-5/35">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPreviewInvitation(invitation)}
                                    className="gap-1 cursor-pointer"
                                    title="Vista previa"
                                >
                                    <Eye className="size-3.5" />
                                    <span>Ver</span>
                                </Button>
                                <Button
                                    render={<Link href={`/invitations/${invitation.id}/messages`} />}
                                    variant="outline"
                                    size="sm"
                                    className="gap-1 cursor-pointer"
                                    title="Buzón de mensajes"
                                >
                                    <MessageSquare className="size-3.5" />
                                    <span>Buzón</span>
                                </Button>
                                <Button
                                    render={<Link href={`/invitations/${invitation.id}/guests`} />}
                                    variant="outline"
                                    size="sm"
                                    className="gap-1 cursor-pointer"
                                    title="Lista de invitados"
                                >
                                    <Users className="size-3.5" />
                                    <span>Invitados</span>
                                </Button>
                                <Button
                                    render={<Link href={`/editor/${invitation.id}`} />}
                                    size="sm"
                                    className="flex-1 min-w-[110px] gap-1.5 cursor-pointer"
                                >
                                    <Pencil className="size-3.5 text-brand-1" />
                                    <span>Editar</span>
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => setArchiveTarget(invitation)}
                                    className="text-muted-foreground hover:text-destructive cursor-pointer"
                                    title="Archivar invitación"
                                    aria-label="Archivar invitación"
                                >
                                    <Archive className="size-4" />
                                </Button>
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

            {/* Modal Vista Previa */}
            <Dialog
                open={Boolean(previewInvitation)}
                onOpenChange={(open) => {
                    if (!open) setPreviewInvitation(null);
                }}
            >
                <DialogContent className="w-[calc(100%-1rem)] sm:w-full sm:max-w-4xl h-[90dvh] flex flex-col gap-0 p-0 overflow-hidden bg-card">
                    {previewInvitation && (
                        <>
                            <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border bg-brand-5/50 shrink-0 pr-12">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <DialogTitle className="text-base font-bold break-words">
                                            {previewInvitation.name}
                                        </DialogTitle>
                                        <DialogDescription className="text-xs">
                                            Vista previa actual de tu invitación
                                        </DialogDescription>
                                    </div>
                                    <div className="hidden md:inline-flex items-center rounded-lg border border-border bg-card p-1 gap-1 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => setPreviewViewport("mobile")}
                                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                                                previewViewport === "mobile"
                                                    ? "bg-primary text-primary-foreground"
                                                    : "text-muted-foreground"
                                            }`}
                                        >
                                            <Smartphone className="size-3.5" />
                                            <span>Móvil</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPreviewViewport("desktop")}
                                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                                                previewViewport === "desktop"
                                                    ? "bg-primary text-primary-foreground"
                                                    : "text-muted-foreground"
                                            }`}
                                        >
                                            <Monitor className="size-3.5" />
                                            <span>Desktop</span>
                                        </button>
                                    </div>
                                </div>
                            </DialogHeader>

                            <div className="flex-1 overflow-y-auto bg-brand-4/40 p-2 sm:p-6 flex justify-center items-start">
                                <div
                                    className={`w-full overflow-hidden rounded-2xl border border-border bg-white shadow-xl transition-all duration-300 ${
                                        previewViewport === "mobile" ? "max-w-[390px]" : "max-w-3xl"
                                    }`}
                                >
                                    <InvitationCanvas
                                        blocks={previewInvitation.blocks}
                                        theme={previewInvitation.theme}
                                        timezone={previewInvitation.timezone}
                                        mode="preview"
                                    />
                                </div>
                            </div>

                            <DialogFooter className="m-0 px-4 sm:px-6 py-3 border-t border-border bg-card shrink-0 flex-col-reverse sm:flex-row gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPreviewInvitation(null)}
                                    className="w-full sm:w-auto cursor-pointer"
                                >
                                    Cerrar
                                </Button>
                                <Button
                                    render={<Link href={`/editor/${previewInvitation.id}`} />}
                                    className="w-full sm:w-auto gap-1.5 cursor-pointer"
                                >
                                    <Pencil className="size-3.5 text-brand-1" />
                                    <span>Abrir editor</span>
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Modal Confirmar Archivado */}
            <Dialog
                open={Boolean(archiveTarget)}
                onOpenChange={(open) => {
                    if (!open && !isArchiving) setArchiveTarget(null);
                }}
            >
                <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-sm bg-card">
                    {archiveTarget && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Archivar invitación</DialogTitle>
                                <DialogDescription>
                                    ¿Deseas archivar{" "}
                                    <span className="font-semibold text-foreground">
                                        {archiveTarget.name}
                                    </span>
                                    ? Dejará de mostrarse en tu listado activo pero conservará su historial.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isArchiving}
                                    onClick={() => setArchiveTarget(null)}
                                    className="w-full sm:w-auto cursor-pointer"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    disabled={isArchiving}
                                    onClick={handleConfirmArchive}
                                    className="w-full sm:w-auto gap-1.5 cursor-pointer"
                                >
                                    {isArchiving && <Loader2 className="size-3.5 animate-spin" />}
                                    <span>Archivar</span>
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

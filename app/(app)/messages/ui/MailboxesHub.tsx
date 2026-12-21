"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { InvitationStatus } from "@prisma/client";
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    Info,
    MessageSquare,
    MessageSquareHeart,
    Pencil,
    Plus,
    Search,
    Users,
} from "lucide-react";

import { IInvitationExtended, PaginatedComponentProps } from "@/interfaces";
import {
    EVENT_TYPE_LABELS,
    INVITATION_STATUS_LABELS,
} from "@/lib/templates/event-labels";
import { formatDate } from "@/utils/format-date";
import { updateURL } from "@/utils/update-url";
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
import { Input } from "@/components/ui/input";

interface MailboxesHubProps extends PaginatedComponentProps<IInvitationExtended> {
    unassignedCount?: number;
}

export function MailboxesHub({
    data,
    total,
    totalPages,
    page = 1,
    take = 12,
    search = "",
    isAdmin = false,
    unassignedCount = 0,
}: MailboxesHubProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [searchTerm, setSearchTerm] = useState(search);
    const [isPending, startTransition] = useTransition();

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

    return (
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
            {/* Encabezado */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-brand-5/70 p-4 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-2 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                        <MessageSquareHeart className="size-3" />
                        <span>Buzones privados</span>
                    </div>
                    <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-foreground">
                        Mensajes por invitación
                    </h1>
                    <p className="text-sm text-muted-foreground max-w-2xl">
                        Cada invitación tiene su propio buzón privado. Selecciona un evento para leer felicitaciones, confirmar asistencias y agregar mensajes manuales.
                    </p>
                </div>

                <Button
                    render={<Link href="/invitations" />}
                    variant="outline"
                    className="w-full sm:w-auto justify-center gap-1.5 shrink-0 bg-card cursor-pointer"
                >
                    <span>Ver mis invitaciones</span>
                </Button>
            </div>

            {isAdmin && unassignedCount > 0 && (
                <div className="flex items-start gap-3 rounded-xl border border-border bg-brand-2/35 p-4 text-xs text-foreground">
                    <Info className="size-4 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                        Tienes{" "}
                        <strong>
                            {unassignedCount} mensaje{unassignedCount === 1 ? "" : "s"}
                        </strong>{" "}
                        previos sin invitación asignada. Abre el buzón de la invitación correspondiente para vincularlos desde el botón de administrador.
                    </p>
                </div>
            )}

            {/* Buscador */}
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
                            placeholder="Buscar invitación por nombre o slug..."
                            className="pl-9 h-9 bg-card"
                        />
                    </div>
                    <Button
                        type="submit"
                        variant="secondary"
                        size="sm"
                        className="h-9 px-3 shrink-0 cursor-pointer"
                    >
                        Buscar
                    </Button>
                </form>

                <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {total} {total === 1 ? "buzón disponible" : "buzones disponibles"}
                </span>
            </div>

            <FilterTransitionBar isPending={isPending} label="Actualizando buzones…" />

            {/* Grid de buzones */}
            <div className={`transition-opacity ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
            {data.length === 0 ? (
                <Card className="border-dashed bg-card/80 py-12 text-center">
                    <CardContent className="flex flex-col items-center justify-center space-y-3">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-3 text-foreground">
                            <MessageSquareHeart className="size-6" />
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-base font-semibold text-foreground">
                                {search
                                    ? "No encontramos buzones con ese filtro"
                                    : "Aún no tienes invitaciones creadas"}
                            </h2>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                {search
                                    ? "Intenta con otro nombre o limpia la búsqueda."
                                    : "Crea una invitación desde el catálogo de plantillas para activar su buzón privado."}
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
                    {data.map((invitation) => {
                        const messageCount = invitation._count?.messages ?? 0;
                        const attendanceCount = invitation._count?.attendances ?? 0;

                        return (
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
                                        /{invitation.slug}
                                    </CardDescription>
                                </CardHeader>

                                <CardContent className="space-y-3 text-xs text-muted-foreground">
                                    <div className="flex items-center gap-1.5">
                                        <Calendar className="size-3.5 shrink-0" />
                                        <span>
                                            Evento:{" "}
                                            <strong className="font-medium text-foreground">
                                                {formatDate(invitation.eventDate, invitation.timezone)}
                                            </strong>
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="rounded-xl border border-border bg-brand-5/55 px-3 py-2 flex items-center gap-2">
                                            <MessageSquare className="size-3.5 text-foreground shrink-0" />
                                            <div>
                                                <p className="text-sm font-bold text-foreground leading-none">
                                                    {messageCount}
                                                </p>
                                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                                    Mensaje{messageCount === 1 ? "" : "s"}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="rounded-xl border border-border bg-brand-5/55 px-3 py-2 flex items-center gap-2">
                                            <Users className="size-3.5 text-foreground shrink-0" />
                                            <div>
                                                <p className="text-sm font-bold text-foreground leading-none">
                                                    {attendanceCount}
                                                </p>
                                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                                    Confirmaciones
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>

                                <CardFooter className="flex flex-wrap items-center gap-2 pt-3 bg-brand-5/35">
                                    <Button
                                        render={<Link href={`/invitations/${invitation.id}/messages`} />}
                                        size="sm"
                                        className="flex-1 min-w-[130px] gap-1.5 cursor-pointer"
                                    >
                                        <MessageSquareHeart className="size-3.5 text-brand-1" />
                                        <span>Abrir buzón</span>
                                    </Button>

                                    <Button
                                        render={<Link href={`/editor/${invitation.id}`} />}
                                        variant="outline"
                                        size="icon-sm"
                                        title="Abrir editor"
                                        aria-label="Abrir editor"
                                        className="cursor-pointer"
                                    >
                                        <Pencil className="size-3.5" />
                                    </Button>
                                </CardFooter>
                            </Card>
                        );
                    })}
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
        </div>
    );
}

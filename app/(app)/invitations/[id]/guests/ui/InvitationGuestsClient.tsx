"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    AttendanceStatus,
    DeliveryChannel,
    DeliveryStatus,
    InvitationDelivery,
} from "@prisma/client";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
    ArrowLeft,
    Check,
    ChevronLeft,
    ChevronRight,
    FileSpreadsheet,
    Link2,
    Loader2,
    Mail,
    Phone,
    Search,
    Send,
    Trash2,
    UserPlus,
    Users,
    X,
} from "lucide-react";

import { deleteAttendance, importGuests } from "@/actions/attendance";
import { IAttendanceExtended, ISendableInvitation, PaginatedComponentProps } from "@/interfaces";
import { ATTENDANCE_STATUS_LABELS } from "@/lib/templates/event-labels";
import { GuestRow, guestRowSchema } from "@/schema/attendance.schema";
import { DEFAULT_TIMEZONE, formatDate, formatTime } from "@/utils/format-date";
import { updateURL } from "@/utils/update-url";
import { buildGuestInvitationLink } from "@/utils/utils";
import { FilterTransitionBar } from "@/components/saas/Loaders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { GuestImportDialog } from "./GuestImportDialog";
import { SendInvitationsDialog } from "./SendInvitationsDialog";

interface InvitationGuestsClientProps extends PaginatedComponentProps<IAttendanceExtended> {
    invitation: ISendableInvitation;
    whatsappConnected: boolean;
    status: AttendanceStatus | "ALL";
}

const CHANNEL_LABELS: Record<DeliveryChannel, string> = {
    WHATSAPP: "WhatsApp",
    EMAIL: "Correo",
};

// Etiquetas del filtro; el Select las usa también para mostrar la opción elegida.
const STATUS_FILTER_LABELS: Record<AttendanceStatus | "ALL", string> = {
    ALL: "Todos los estados",
    ...ATTENDANCE_STATUS_LABELS,
};

// Resultado del envío más reciente al invitado.
function LastDelivery({ delivery }: { delivery?: InvitationDelivery }) {
    if (!delivery) {
        return <span className="text-muted-foreground">Sin enviar</span>;
    }
    const isSent = delivery.status === DeliveryStatus.SENT;
    return (
        <span
            className={`inline-flex items-center gap-1 ${isSent ? "text-emerald-700" : "text-destructive"}`}
            title={delivery.error ?? undefined}
        >
            {isSent ? <Check className="size-3.5" /> : <X className="size-3.5" />}
            {CHANNEL_LABELS[delivery.channel]} · {formatDate(delivery.createdAt, DEFAULT_TIMEZONE)}, {formatTime(delivery.createdAt)}
        </span>
    );
}

const STATUS_BADGE_CLASS: Record<AttendanceStatus, string> = {
    PENDING: "bg-amber-100 text-amber-800 border-amber-200",
    CONFIRMED: "bg-emerald-100 text-emerald-800 border-emerald-200",
    DECLINED: "bg-rose-100 text-rose-800 border-rose-200",
};

const EMPTY_GUEST: GuestRow = { name: "", phone: "", email: "", maxAttendees: 1 };

export function InvitationGuestsClient({
    invitation,
    whatsappConnected,
    data,
    total,
    totalPages,
    page = 1,
    take = 20,
    search = "",
    status,
}: InvitationGuestsClientProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [searchTerm, setSearchTerm] = useState(search);
    const [isPending, startTransition] = useTransition();
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isSendOpen, setIsSendOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<IAttendanceExtended | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const form = useForm<GuestRow>({
        resolver: zodResolver(guestRowSchema),
        defaultValues: EMPTY_GUEST,
    });

    const navigate = (newParams: Parameters<typeof updateURL>[0]["newParams"]) =>
        startTransition(() => {
            updateURL({ router, pathname, searchParams, newParams, defaultTake: 20 });
        });

    const handleAddGuest = async (values: GuestRow) => {
        const result = await importGuests({ invitationId: invitation.id, guests: [values] });
        if (!result.ok) {
            toast.error(result.message);
            return;
        }
        toast.success(result.message);
        form.reset(EMPTY_GUEST);
        setIsAddOpen(false);
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget || isDeleting) return;
        setIsDeleting(true);
        try {
            const result = await deleteAttendance(deleteTarget.id);
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success(result.message);
            setDeleteTarget(null);
        } catch {
            toast.error("No se pudo eliminar al invitado");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleCopyLink = async (token: string) => {
        try {
            await navigator.clipboard.writeText(buildGuestInvitationLink(invitation.slug, token));
            toast.success("Enlace personal copiado");
        } catch {
            toast.error("No se pudo copiar el enlace");
        }
    };

    const hasFilters = Boolean(search) || status !== "ALL";

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 space-y-6">
            {/* Encabezado */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-brand-5/70 p-4 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1 min-w-0">
                    <Link
                        href="/invitations"
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-3.5" />
                        Mis Invitaciones
                    </Link>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight break-words">
                        Invitados · {invitation.name}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Agrega a tus invitados uno por uno o impórtalos desde Excel o una lista de números.
                    </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row shrink-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsImportOpen(true)}
                        className="justify-center gap-1.5 cursor-pointer"
                    >
                        <FileSpreadsheet className="size-4" />
                        <span>Importar</span>
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsAddOpen(true)}
                        className="justify-center gap-1.5 cursor-pointer"
                    >
                        <UserPlus className="size-4" />
                        <span>Agregar invitado</span>
                    </Button>
                    <Button
                        type="button"
                        onClick={() => setIsSendOpen(true)}
                        disabled={total === 0 && !hasFilters}
                        className="justify-center gap-1.5 cursor-pointer"
                    >
                        <Send className="size-4 text-brand-1" />
                        <span>Enviar invitaciones</span>
                    </Button>
                </div>
            </div>

            {/* Filtros */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        navigate({ search: searchTerm, page: 1 });
                    }}
                    className="flex w-full sm:max-w-md items-center gap-2"
                >
                    <div className="relative flex-1 min-w-0">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar por nombre, teléfono o correo..."
                            aria-label="Buscar invitados"
                            className="pl-9 h-9 bg-card"
                        />
                    </div>
                    <Button type="submit" variant="secondary" size="sm" className="h-9 px-3 shrink-0 cursor-pointer">
                        Buscar
                    </Button>
                </form>

                <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-3">
                    <Select
                        value={status}
                        items={STATUS_FILTER_LABELS}
                        onValueChange={(value) => {
                            if (value !== null) {
                                navigate({ status: String(value), page: 1 });
                            }
                        }}
                    >
                        <SelectTrigger className="flex-1 sm:flex-none sm:w-44 min-w-0 h-9 bg-card" aria-label="Filtrar por estado">
                            <SelectValue placeholder="Estado" />
                        </SelectTrigger>
                        <SelectContent>
                            {Object.entries(STATUS_FILTER_LABELS).map(([value, label]) => (
                                <SelectItem key={value} value={value}>
                                    {label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {total} {total === 1 ? "invitado" : "invitados"}
                    </span>
                </div>
            </div>

            <FilterTransitionBar isPending={isPending} label="Actualizando invitados…" />

            {/* Lista / Estado vacío */}
            <div className={`transition-opacity ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
            {data.length === 0 ? (
                <Card className="border-dashed bg-card/80 py-12 text-center">
                    <CardContent className="flex flex-col items-center justify-center space-y-3">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-3 text-foreground">
                            <Users className="size-6" />
                        </div>
                        <h2 className="text-base font-semibold text-foreground">
                            {hasFilters ? "No hay invitados con esos filtros" : "Todavía no tienes invitados"}
                        </h2>
                        {!hasFilters && (
                            <p className="text-xs text-muted-foreground max-w-sm">
                                Importa tu lista desde Excel o pega los números de tus invitados.
                            </p>
                        )}
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* Desktop: tabla */}
                    <div className="hidden md:block overflow-hidden rounded-2xl border border-border bg-card">
                        <table className="w-full text-sm">
                            <thead className="bg-brand-5/60 text-left text-xs text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3 font-medium">Nombre</th>
                                    <th className="px-4 py-3 font-medium">Teléfono</th>
                                    <th className="px-4 py-3 font-medium">Correo</th>
                                    <th className="px-4 py-3 font-medium text-center">Lugares</th>
                                    <th className="px-4 py-3 font-medium">Estado</th>
                                    <th className="px-4 py-3 font-medium">Envío</th>
                                    <th className="px-4 py-3" aria-label="Acciones" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {data.map((attendance) => (
                                    <tr key={attendance.id}>
                                        <td className="px-4 py-3 font-medium">{attendance.guest.name}</td>
                                        <td className="px-4 py-3 text-muted-foreground">{attendance.guest.phone || "—"}</td>
                                        <td className="px-4 py-3 text-muted-foreground">{attendance.guest.email || "—"}</td>
                                        <td className="px-4 py-3 text-center">{attendance.maxAttendees}</td>
                                        <td className="px-4 py-3">
                                            <Badge variant="outline" className={STATUS_BADGE_CLASS[attendance.status]}>
                                                {ATTENDANCE_STATUS_LABELS[attendance.status]}
                                                {attendance.status === AttendanceStatus.CONFIRMED && ` · ${attendance.attendeeCount}`}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <LastDelivery delivery={attendance.deliveries[0]} />
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                onClick={() => handleCopyLink(attendance.token)}
                                                className="text-muted-foreground cursor-pointer"
                                                aria-label={`Copiar enlace personal de ${attendance.guest.name}`}
                                                title="Copiar enlace personal"
                                            >
                                                <Link2 className="size-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                onClick={() => setDeleteTarget(attendance)}
                                                className="text-muted-foreground hover:text-destructive cursor-pointer"
                                                aria-label={`Quitar a ${attendance.guest.name}`}
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Móvil: tarjetas */}
                    <div className="grid gap-3 md:hidden">
                        {data.map((attendance) => (
                            <Card key={attendance.id} className="bg-card">
                                <CardContent className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 space-y-1.5">
                                        <p className="font-semibold break-words">{attendance.guest.name}</p>
                                        {attendance.guest.phone && (
                                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                <Phone className="size-3.5 shrink-0" />
                                                {attendance.guest.phone}
                                            </p>
                                        )}
                                        {attendance.guest.email && (
                                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground break-all">
                                                <Mail className="size-3.5 shrink-0" />
                                                {attendance.guest.email}
                                            </p>
                                        )}
                                        <div className="flex items-center gap-2 pt-1 text-xs">
                                            <Badge variant="outline" className={STATUS_BADGE_CLASS[attendance.status]}>
                                                {ATTENDANCE_STATUS_LABELS[attendance.status]}
                                                {attendance.status === AttendanceStatus.CONFIRMED && ` · ${attendance.attendeeCount}`}
                                            </Badge>
                                            <span className="text-muted-foreground">
                                                {attendance.maxAttendees}{" "}
                                                {attendance.maxAttendees === 1 ? "lugar" : "lugares"}
                                            </span>
                                        </div>
                                        <p className="text-xs">
                                            <LastDelivery delivery={attendance.deliveries[0]} />
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 flex-col">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        onClick={() => handleCopyLink(attendance.token)}
                                        className="text-muted-foreground cursor-pointer"
                                        aria-label={`Copiar enlace personal de ${attendance.guest.name}`}
                                    >
                                        <Link2 className="size-4" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        onClick={() => setDeleteTarget(attendance)}
                                        className="text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                                        aria-label={`Quitar a ${attendance.guest.name}`}
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </>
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
                            onClick={() => navigate({ page: page - 1 })}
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
                            onClick={() => navigate({ page: page + 1 })}
                            className="gap-1 cursor-pointer"
                        >
                            <span>Siguiente</span>
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Agregar invitado */}
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Agregar invitado</DialogTitle>
                        <DialogDescription>Necesitamos al menos su teléfono o su correo.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={form.handleSubmit(handleAddGuest)} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="guest-name">Nombre</Label>
                            <Input id="guest-name" {...form.register("name")} aria-invalid={Boolean(form.formState.errors.name)} />
                            {form.formState.errors.name && (
                                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                            )}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="guest-phone">Teléfono</Label>
                                <Input id="guest-phone" type="tel" placeholder="461 123 4567" {...form.register("phone")} aria-invalid={Boolean(form.formState.errors.phone)} />
                                {form.formState.errors.phone && (
                                    <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="guest-places">Lugares</Label>
                                <Input id="guest-places" type="number" min={1} max={50} {...form.register("maxAttendees", { valueAsNumber: true })} aria-invalid={Boolean(form.formState.errors.maxAttendees)} />
                                {form.formState.errors.maxAttendees && (
                                    <p className="text-xs text-destructive">{form.formState.errors.maxAttendees.message}</p>
                                )}
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="guest-email">Correo</Label>
                            <Input id="guest-email" type="email" {...form.register("email")} aria-invalid={Boolean(form.formState.errors.email)} />
                            {form.formState.errors.email && (
                                <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
                            )}
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="cursor-pointer">
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={form.formState.isSubmitting} className="gap-1.5 cursor-pointer">
                                {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                Agregar
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <GuestImportDialog
                invitationId={invitation.id}
                open={isImportOpen}
                onOpenChange={setIsImportOpen}
            />

            <SendInvitationsDialog
                invitation={invitation}
                whatsappConnected={whatsappConnected}
                open={isSendOpen}
                onOpenChange={setIsSendOpen}
            />

            {/* Confirmar eliminación */}
            <Dialog
                open={Boolean(deleteTarget)}
                onOpenChange={(open) => {
                    if (!open) setDeleteTarget(null);
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>¿Quitar a este invitado?</DialogTitle>
                        <DialogDescription>
                            {deleteTarget?.guest.name} dejará de estar en la lista de esta invitación. Sus mensajes se conservan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)} className="cursor-pointer">
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={isDeleting}
                            onClick={handleConfirmDelete}
                            className="gap-1.5 cursor-pointer"
                        >
                            {isDeleting && <Loader2 className="size-4 animate-spin" />}
                            Quitar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

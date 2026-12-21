"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AttendanceStatus } from "@prisma/client";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
    ArrowLeft,
    Check,
    ChevronLeft,
    ChevronRight,
    Copy,
    Eye,
    Heart,
    Link2,
    Loader2,
    MessageSquare,
    Monitor,
    Pencil,
    Plus,
    Search,
    Smartphone,
    Trash2,
    X,
} from "lucide-react";

import "@/app/styles/citla-legacy.css";
import {
    assignUnassignedMessagesToInvitation,
    createUpdateMessage,
    deleteMessage,
} from "@/actions/message";
import {
    IInvitationExtended,
    IMessageExtended,
    ITemplateTheme,
    PaginatedComponentProps,
} from "@/interfaces";
import {
    EVENT_TYPE_LABELS,
    INVITATION_STATUS_LABELS,
} from "@/lib/templates/event-labels";
import { MessageFormData, messageSchema } from "@/schema/message.schema";
import { DEFAULT_TIMEZONE, formatDate, formatTime } from "@/utils/format-date";
import { updateURL } from "@/utils/update-url";
import { parseTheme } from "@/components/invitation-renderer/block-parsers";
import { InvitationCanvas } from "@/components/invitation-renderer/InvitationCanvas";
import { FilterTransitionBar } from "@/components/saas/Loaders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";

interface InvitationMessagesClientProps
    extends PaginatedComponentProps<IMessageExtended> {
    invitation: IInvitationExtended;
    unassignedCount?: number;
}

interface MailboxVisualTokens {
    wrapperBg: string;
    topBar: string;
    titleText: string;
    subtitleText: string;
    pillBox: string;
    pillAccent: string;
    searchInput: string;
    emptyBox: string;
    cardColors: [string, string, string, string];
    avatar: string;
    cardName: string;
    cardContent: string;
    cardMeta: string;
    cardActionBtn: string;
    heartAccent: string;
    displayFont: string;
}

const getDisplayFontClass = (fontDisplay?: string): string => {
    switch (fontDisplay) {
        case "Maliatons-Regular":
            return "maliatons";
        case "Playfair Display":
            return "font-serif";
        case "Fredoka":
            return "font-display";
        default:
            return "font-sans";
    }
};

const getMailboxTokens = (theme: ITemplateTheme): MailboxVisualTokens => {
    const displayFont = getDisplayFontClass(theme.fontDisplay);

    switch (theme.preset) {
        case "invitta":
            return {
                wrapperBg: "bg-brand-5",
                topBar: "bg-card/90 border-border text-foreground",
                titleText: "text-foreground",
                subtitleText: "text-muted-foreground",
                pillBox: "bg-card border-border text-foreground",
                pillAccent: "text-primary",
                searchInput: "bg-card border-border text-foreground",
                emptyBox: "bg-card/90 border-border text-foreground",
                cardColors: [
                    "bg-card border-border text-foreground",
                    "bg-brand-2/30 border-brand-3 text-foreground",
                    "bg-brand-3/40 border-border text-foreground",
                    "bg-brand-4/45 border-border text-foreground",
                ],
                avatar: "bg-primary text-brand-1",
                cardName: "text-foreground",
                cardContent: "text-foreground/85",
                cardMeta: "text-muted-foreground border-border/60",
                cardActionBtn: "bg-card/90 hover:bg-brand-5 text-muted-foreground border-border",
                heartAccent: "text-primary fill-brand-2",
                displayFont,
            };
        case "editorial":
            return {
                wrapperBg: "bg-stone-50",
                topBar: "bg-white/90 border-stone-200 text-stone-900",
                titleText: "text-stone-900",
                subtitleText: "text-stone-600",
                pillBox: "bg-white border-stone-200 text-stone-900",
                pillAccent: "text-stone-900",
                searchInput: "bg-white border-stone-300 text-stone-900",
                emptyBox: "bg-white/90 border-stone-200 text-stone-900",
                cardColors: [
                    "bg-white border-stone-200 text-stone-900",
                    "bg-stone-100/80 border-stone-200 text-stone-900",
                    "bg-stone-50 border-stone-300 text-stone-900",
                    "bg-white border-stone-300 text-stone-900",
                ],
                avatar: "bg-stone-900 text-stone-50",
                cardName: "text-stone-900",
                cardContent: "text-stone-700",
                cardMeta: "text-stone-500 border-stone-200",
                cardActionBtn: "bg-white hover:bg-stone-100 text-stone-600 border-stone-200",
                heartAccent: "text-stone-700 fill-stone-300",
                displayFont,
            };
        case "midnight":
            return {
                wrapperBg: "bg-neutral-950",
                topBar: "bg-neutral-900/90 border-neutral-800 text-neutral-100",
                titleText: "text-white",
                subtitleText: "text-neutral-400",
                pillBox: "bg-neutral-900 border-brand-2/30 text-neutral-100",
                pillAccent: "text-brand-2",
                searchInput: "bg-neutral-900 border-neutral-800 text-neutral-100",
                emptyBox: "bg-neutral-900/90 border-neutral-800 text-neutral-100",
                cardColors: [
                    "bg-neutral-900 border-neutral-800 text-neutral-100",
                    "bg-neutral-900/95 border-brand-2/25 text-neutral-100",
                    "bg-neutral-800/80 border-neutral-700 text-neutral-100",
                    "bg-neutral-900 border-neutral-700 text-neutral-100",
                ],
                avatar: "bg-brand-2 text-neutral-950",
                cardName: "text-white",
                cardContent: "text-neutral-300",
                cardMeta: "text-neutral-400 border-neutral-800",
                cardActionBtn: "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700",
                heartAccent: "text-brand-2 fill-brand-2",
                displayFont,
            };
        default:
            return {
                wrapperBg: "bg-[#f1ede4] crumpled-paper-texture",
                topBar: "bg-white/85 border-neutral-200/90 text-neutral-800",
                titleText: "text-neutral-900",
                subtitleText: "text-neutral-600",
                pillBox: "bg-white/90 border-pink-200/80 text-neutral-800",
                pillAccent: "text-pink-600",
                searchInput: "bg-white/95 border-neutral-300 text-neutral-900",
                emptyBox: "bg-white/85 border-neutral-200 text-neutral-800",
                cardColors: [
                    "bg-[#fffafc] border-pink-200/90 text-neutral-800",
                    "bg-[#fffef7] border-amber-200/90 text-neutral-800",
                    "bg-[#fdfaff] border-purple-200/90 text-neutral-800",
                    "bg-[#f8fbf9] border-emerald-200/90 text-neutral-800",
                ],
                avatar: "bg-neutral-900 text-amber-50",
                cardName: "text-neutral-900",
                cardContent: "text-neutral-700",
                cardMeta: "text-neutral-400 border-neutral-100/80",
                cardActionBtn: "bg-white/85 hover:bg-white text-neutral-500 border-neutral-200/70",
                heartAccent: "text-pink-400 fill-pink-400",
                displayFont,
            };
    }
};

const ATTENDANCE_LABELS: Record<
    AttendanceStatus,
    { label: string; badgeClass: string }
> = {
    CONFIRMED: {
        label: "Confirmado",
        badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
    PENDING: {
        label: "Pendiente",
        badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    },
    DECLINED: {
        label: "No asiste",
        badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    },
};

export function InvitationMessagesClient({
    invitation,
    data,
    total,
    totalPages,
    page = 1,
    take = 24,
    search = "",
    isAdmin = false,
    unassignedCount = 0,
}: InvitationMessagesClientProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const parsedTheme = parseTheme(invitation.theme);
    const tokens = getMailboxTokens(parsedTheme);
    const isPaperPreset = Boolean(
        parsedTheme.paperTexture || parsedTheme.preset === "citla"
    );

    const [searchTerm, setSearchTerm] = useState(search);
    const [isPending, startTransition] = useTransition();
    const [copiedId, setCopiedId] = useState<number | null>(null);

    // Modales
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingMessage, setEditingMessage] = useState<IMessageExtended | null>(null);
    const [isSavingMessage, setIsSavingMessage] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState<IMessageExtended | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewViewport, setPreviewViewport] = useState<"mobile" | "desktop">("mobile");

    const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
    const [isAssigning, setIsAssigning] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<MessageFormData>({
        resolver: zodResolver(messageSchema),
        defaultValues: {
            name: "",
            content: "",
            invitationId: invitation.id,
        },
    });

    const openCreateModal = () => {
        setEditingMessage(null);
        reset({
            name: "",
            content: "",
            invitationId: invitation.id,
        });
        setIsFormOpen(true);
    };

    const openEditModal = (msg: IMessageExtended) => {
        setEditingMessage(msg);
        reset({
            id: msg.id,
            name: msg.name,
            content: msg.content,
            invitationId: invitation.id,
        });
        setIsFormOpen(true);
    };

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

    const handleClearSearch = () => {
        setSearchTerm("");
        startTransition(() => {
            updateURL({
                router,
                pathname,
                searchParams,
                newParams: {
                    search: "",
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

    const handleCopy = (id: number, text: string) => {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
            navigator.clipboard.writeText(text);
        }
        setCopiedId(id);
        toast.success("Mensaje copiado al portapapeles");
        setTimeout(() => setCopiedId(null), 2000);
    };

    const onSubmitMessage = async (values: MessageFormData) => {
        if (isSavingMessage) return;
        setIsSavingMessage(true);

        try {
            const res = await createUpdateMessage({
                ...(editingMessage ? { id: editingMessage.id } : {}),
                name: values.name.trim(),
                content: values.content.trim(),
                invitationId: invitation.id,
            });

            if (!res.ok) {
                toast.error(res.message || "No se pudo guardar el mensaje");
                return;
            }

            toast.success(res.message);
            setIsFormOpen(false);
            setEditingMessage(null);
            reset({
                name: "",
                content: "",
                invitationId: invitation.id,
            });
        } catch {
            toast.error("Error inesperado al guardar el mensaje");
        } finally {
            setIsSavingMessage(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget || isDeleting) return;
        setIsDeleting(true);

        try {
            const res = await deleteMessage(deleteTarget.id);
            if (!res.ok) {
                toast.error(res.message || "No se pudo eliminar el mensaje");
                return;
            }
            toast.success(res.message);
            setDeleteTarget(null);
        } catch {
            toast.error("No se pudo eliminar el mensaje");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleAssignUnassigned = async () => {
        if (isAssigning) return;
        setIsAssigning(true);

        try {
            const res = await assignUnassignedMessagesToInvitation(invitation.id);
            if (!res.ok) {
                toast.error(res.message);
                return;
            }
            toast.success(res.message);
            setIsAssignDialogOpen(false);
        } catch {
            toast.error("No se pudieron vincular los mensajes previos");
        } finally {
            setIsAssigning(false);
        }
    };

    return (
        <div
            className={`relative flex-1 w-full overflow-hidden flex flex-col items-center justify-start py-6 sm:py-8 px-4 sm:px-6 ${tokens.wrapperBg}`}
        >
            {isPaperPreset && (
                <>
                    <div className="absolute inset-0 paper-wrinkle-overlay opacity-60 mix-blend-overlay pointer-events-none" />
                    <div className="absolute inset-0 opacity-[0.08] mix-blend-multiply bg-[radial-gradient(#2d241e_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

                    {/* Banderillas superiores */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-screen max-w-none flex justify-center pointer-events-none z-0 overflow-hidden">
                        <Image
                            src="/img/up.png"
                            alt="Banderillas decorativas"
                            width={1920}
                            height={800}
                            className="w-full min-w-[650px] sm:min-w-full h-auto object-cover object-top mix-blend-multiply opacity-80"
                            priority
                        />
                    </div>

                    {/* Estrellas flotantes */}
                    <div className="absolute top-12 left-4 sm:left-14 pointer-events-none z-0 animate-float-slow">
                        <Image
                            src="/img/star-1.png"
                            alt="Estrella decorativa 1"
                            width={150}
                            height={150}
                            className="w-14 sm:w-18 h-auto -rotate-12 drop-shadow-md opacity-90"
                        />
                    </div>
                    <div className="absolute top-16 right-4 sm:right-16 pointer-events-none z-0 animate-float-reverse">
                        <Image
                            src="/img/star2.png"
                            alt="Estrella decorativa 2"
                            width={180}
                            height={180}
                            className="w-16 sm:w-20 h-auto rotate-12 drop-shadow-md opacity-90"
                        />
                    </div>
                </>
            )}

            <div className="relative z-10 w-full max-w-3xl mx-auto pb-12 space-y-6">
                {/* Barra superior contextual */}
                <div
                    className={`flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-3xl backdrop-blur-md border shadow-sm ${tokens.topBar}`}
                >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <Button
                            render={<Link href="/messages" />}
                            variant="outline"
                            size="sm"
                            className="gap-1.5 bg-white/90 text-neutral-800 border-neutral-300 cursor-pointer"
                        >
                            <ArrowLeft className="size-3.5" />
                            <span>Buzones</span>
                        </Button>

                        <Badge variant="outline" className="bg-white/80 text-neutral-800 border-neutral-300">
                            {EVENT_TYPE_LABELS[invitation.eventType]}
                        </Badge>

                        <Badge variant="secondary" className="bg-brand-2 text-foreground">
                            {INVITATION_STATUS_LABELS[invitation.status]}
                        </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsPreviewOpen(true)}
                            className="gap-1.5 bg-white/90 text-neutral-800 border-neutral-300 cursor-pointer"
                        >
                            <Eye className="size-3.5" />
                            <span>Ver Invitación</span>
                        </Button>

                        <Button
                            render={<Link href={`/editor/${invitation.id}`} />}
                            size="sm"
                            className="gap-1.5 cursor-pointer"
                        >
                            <Pencil className="size-3.5 text-brand-1" />
                            <span>Editor</span>
                        </Button>
                    </div>
                </div>

                {/* Banner temporal ADMIN para vincular mensajes previos sin invitationId */}
                {isAdmin && unassignedCount > 0 && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-4 shadow-sm text-foreground">
                        <div className="flex items-start gap-2.5 text-xs">
                            <Link2 className="size-4 shrink-0 mt-0.5 text-primary" />
                            <div>
                                <p className="font-semibold">
                                    Hay {unassignedCount} mensaje{unassignedCount === 1 ? "" : "s"} previos sin invitación vinculada
                                </p>
                                <p className="text-muted-foreground mt-0.5">
                                    Puedes asociarlos de forma permanente a esta invitación para gestionarlos aquí.
                                </p>
                            </div>
                        </div>

                        <Button
                            type="button"
                            size="sm"
                            onClick={() => setIsAssignDialogOpen(true)}
                            className="gap-1.5 shrink-0 cursor-pointer"
                        >
                            <Link2 className="size-3.5 text-brand-1" />
                            <span>Vincular a esta invitación</span>
                        </Button>
                    </div>
                )}

                {/* Hero Header */}
                <div className="text-center space-y-2 pt-2">
                    <h1
                        className={`text-3xl sm:text-5xl font-bold tracking-tight break-words ${tokens.titleText} ${tokens.displayFont}`}
                    >
                        Buzón de {invitation.name}
                    </h1>
                    <p className={`text-xs sm:text-sm max-w-md mx-auto ${tokens.subtitleText}`}>
                        Mensajes, confirmaciones y felicitaciones guardadas de tus invitados
                    </p>

                    {/* Quick Stats Pill */}
                    <div
                        className={`inline-flex flex-wrap items-center justify-center gap-3 mt-3 px-4 py-2 rounded-2xl border shadow-xs ${tokens.pillBox}`}
                    >
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                            <MessageSquare className={`w-4 h-4 ${tokens.pillAccent}`} />
                            <span>{total}</span>
                            <span className="font-normal opacity-75">
                                mensaje{total === 1 ? "" : "s"} en total
                            </span>
                        </div>

                        <span className="opacity-30">•</span>

                        <button
                            type="button"
                            onClick={openCreateModal}
                            className={`inline-flex items-center gap-1 text-xs font-bold hover:underline cursor-pointer ${tokens.pillAccent}`}
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Agregar manual</span>
                        </button>
                    </div>
                </div>

                {/* Search Input conectado a URL / servidor */}
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50 pointer-events-none" />
                        <Input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar por nombre o mensaje..."
                            className={`w-full pl-11 pr-9 h-11 rounded-2xl backdrop-blur-md text-sm shadow-xs ${tokens.searchInput}`}
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                aria-label="Limpiar búsqueda"
                                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </div>
                    <Button
                        type="submit"
                        size="sm"
                        className="h-11 px-4 rounded-2xl shrink-0 cursor-pointer"
                    >
                        Buscar
                    </Button>
                </form>

                <FilterTransitionBar isPending={isPending} label="Actualizando mensajes…" />

                {/* Grid de mensajes */}
                <div className={`transition-opacity ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
                {data.length === 0 ? (
                    <div
                        className={`p-10 rounded-3xl backdrop-blur-md border text-center space-y-3 ${tokens.emptyBox}`}
                    >
                        <span className="text-4xl inline-block">💌</span>
                        <h2 className="text-lg font-bold">
                            {search
                                ? "No se encontraron mensajes"
                                : "Aún no hay mensajes guardados"}
                        </h2>
                        <p className="text-xs opacity-75 max-w-xs mx-auto">
                            {search
                                ? "Intenta con otro término de búsqueda o limpia el filtro."
                                : "Cuando tus invitados confirmen asistencia con un mensaje o agregues uno manualmente, aparecerán aquí."}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {data.map((msg, index) => {
                            const colorClass =
                                tokens.cardColors[index % tokens.cardColors.length];
                            const formattedDate = formatDate(msg.createdAt, DEFAULT_TIMEZONE);
                            const formattedTime = formatTime(msg.createdAt);
                            const attendanceInfo = msg.attendance
                                ? ATTENDANCE_LABELS[msg.attendance.status]
                                : null;

                            return (
                                <div
                                    key={msg.id}
                                    className={`p-5 rounded-3xl border shadow-sm hover:shadow-md transition-all duration-200 relative group flex flex-col justify-between ${colorClass}`}
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2 mb-3">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div
                                                    className={`w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center shrink-0 shadow-xs uppercase ${tokens.avatar}`}
                                                >
                                                    {msg.name.slice(0, 2)}
                                                </div>
                                                <div className="min-w-0">
                                                    <h3
                                                        className={`text-sm font-bold leading-tight truncate ${tokens.cardName}`}
                                                    >
                                                        {msg.name}
                                                    </h3>
                                                    <span className="text-[10px] opacity-65 font-medium block">
                                                        {formattedDate}
                                                        {formattedTime ? ` • ${formattedTime}` : ""}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCopy(msg.id, `${msg.name}: "${msg.content}"`)
                                                    }
                                                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition cursor-pointer ${tokens.cardActionBtn}`}
                                                    title="Copiar mensaje"
                                                    aria-label="Copiar mensaje"
                                                >
                                                    {copiedId === msg.id ? (
                                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="w-3.5 h-3.5" />
                                                    )}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(msg)}
                                                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition cursor-pointer ${tokens.cardActionBtn}`}
                                                    title="Editar mensaje"
                                                    aria-label="Editar mensaje"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTarget(msg)}
                                                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition hover:text-rose-600 cursor-pointer ${tokens.cardActionBtn}`}
                                                    title="Eliminar mensaje"
                                                    aria-label="Eliminar mensaje"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>

                                        {attendanceInfo && msg.attendance && (
                                            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[10px] ${attendanceInfo.badgeClass}`}
                                                >
                                                    {attendanceInfo.label}
                                                    {msg.attendance.attendeeCount > 0
                                                        ? ` (${msg.attendance.attendeeCount})`
                                                        : ""}
                                                </Badge>
                                            </div>
                                        )}

                                        <p
                                            className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap pl-1 mb-2 ${tokens.cardContent}`}
                                        >
                                            &ldquo;{msg.content}&rdquo;
                                        </p>
                                    </div>

                                    <div
                                        className={`pt-2 mt-2 border-t flex items-center justify-between text-[10px] ${tokens.cardMeta}`}
                                    >
                                        <span className="flex items-center gap-1 truncate max-w-[75%]">
                                            <Heart className={`w-3 h-3 shrink-0 ${tokens.heartAccent}`} />
                                            <span className="truncate">{invitation.name}</span>
                                        </span>
                                        <span>#{msg.id}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                </div>

                {/* Paginación en servidor */}
                {totalPages > 1 && (
                    <div
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3 backdrop-blur-md ${tokens.topBar}`}
                    >
                        <span className="text-xs opacity-75">
                            Página {page} de {totalPages}
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page <= 1 || isPending}
                                onClick={() => handlePageChange(page - 1)}
                                className="gap-1 bg-white/90 text-neutral-800 border-neutral-300 cursor-pointer"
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
                                className="gap-1 bg-white/90 text-neutral-800 border-neutral-300 cursor-pointer"
                            >
                                <span>Siguiente</span>
                                <ChevronRight className="size-3.5" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Agregar / Editar Mensaje */}
            <Dialog
                open={isFormOpen}
                onOpenChange={(open) => {
                    if (!open && !isSavingMessage) {
                        setIsFormOpen(false);
                        setEditingMessage(null);
                    }
                }}
            >
                <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-sm bg-card">
                    <form onSubmit={handleSubmit(onSubmitMessage)} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle>
                                {editingMessage ? "Editar Mensaje" : "Agregar Mensaje Manual"}
                            </DialogTitle>
                            <DialogDescription>
                                {editingMessage
                                    ? "Actualiza los datos de esta felicitación."
                                    : "Guarda una felicitación recibida por WhatsApp u otro medio."}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="msg-name">Nombre del Invitado *</Label>
                                <Input
                                    id="msg-name"
                                    placeholder="Ej. Sofía R."
                                    className="h-10"
                                    aria-invalid={Boolean(errors.name)}
                                    {...register("name")}
                                />
                                {errors.name && (
                                    <p className="text-xs text-destructive">{errors.name.message}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="msg-content">Mensaje o Felicitación *</Label>
                                <Textarea
                                    id="msg-content"
                                    rows={3}
                                    placeholder="¡Muchas felicidades! Nos vemos en la fiesta..."
                                    className="resize-none"
                                    aria-invalid={Boolean(errors.content)}
                                    {...register("content")}
                                />
                                {errors.content && (
                                    <p className="text-xs text-destructive">
                                        {errors.content.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isSavingMessage}
                                onClick={() => setIsFormOpen(false)}
                                className="w-full sm:w-auto cursor-pointer"
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSavingMessage}
                                className="w-full sm:w-auto gap-1.5 cursor-pointer"
                            >
                                {isSavingMessage && <Loader2 className="size-3.5 animate-spin" />}
                                <span>
                                    {isSavingMessage
                                        ? "Guardando..."
                                        : editingMessage
                                          ? "Guardar cambios"
                                          : "Guardar Mensaje"}
                                </span>
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Confirmar Eliminación */}
            <Dialog
                open={Boolean(deleteTarget)}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) setDeleteTarget(null);
                }}
            >
                <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-sm bg-card">
                    {deleteTarget && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Eliminar mensaje</DialogTitle>
                                <DialogDescription>
                                    ¿Deseas eliminar el mensaje de{" "}
                                    <span className="font-semibold text-foreground">
                                        {deleteTarget.name}
                                    </span>
                                    ?
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isDeleting}
                                    onClick={() => setDeleteTarget(null)}
                                    className="w-full sm:w-auto cursor-pointer"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    disabled={isDeleting}
                                    onClick={handleConfirmDelete}
                                    className="w-full sm:w-auto gap-1.5 cursor-pointer"
                                >
                                    {isDeleting && <Loader2 className="size-3.5 animate-spin" />}
                                    <span>Eliminar</span>
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Modal Confirmar Vinculación (Solo ADMIN) */}
            <Dialog
                open={isAssignDialogOpen}
                onOpenChange={(open) => {
                    if (!open && !isAssigning) setIsAssignDialogOpen(false);
                }}
            >
                <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-sm bg-card">
                    <DialogHeader>
                        <DialogTitle>Vincular mensajes previos</DialogTitle>
                        <DialogDescription>
                            Se asignarán los {unassignedCount} mensaje
                            {unassignedCount === 1 ? "" : "s"} sin invitación a{" "}
                            <span className="font-semibold text-foreground">
                                {invitation.name}
                            </span>
                            . Esta acción solo se puede realizar una vez por esos mensajes.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isAssigning}
                            onClick={() => setIsAssignDialogOpen(false)}
                            className="w-full sm:w-auto cursor-pointer"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={isAssigning}
                            onClick={handleAssignUnassigned}
                            className="w-full sm:w-auto gap-1.5 cursor-pointer"
                        >
                            {isAssigning && <Loader2 className="size-3.5 animate-spin" />}
                            <span>Vincular mensajes</span>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Modal Vista Previa de Invitación */}
            <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                <DialogContent className="w-[calc(100%-1rem)] sm:w-full sm:max-w-4xl h-[90dvh] flex flex-col gap-0 p-0 overflow-hidden bg-card">
                    <DialogHeader className="px-4 sm:px-6 py-3.5 border-b border-border bg-brand-5/50 shrink-0 pr-12">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                                <DialogTitle className="text-base font-bold break-words">
                                    {invitation.name}
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Vista previa de la invitación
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
                                blocks={invitation.blocks}
                                theme={invitation.theme}
                                timezone={invitation.timezone}
                                mode="preview"
                            />
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

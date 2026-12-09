"use client";

import { useState } from "react";
import Link from "next/link";
import { DeliveryChannel, InvitationStatus } from "@prisma/client";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Send } from "lucide-react";

import { getSendingTargets } from "@/actions/attendance";
import { sendInvitations, updateInvitationMessages } from "@/actions/invitation";
import { ISendableInvitation } from "@/interfaces";
import {
    DEFAULT_EMAIL_MESSAGE,
    DEFAULT_EMAIL_SUBJECT,
    DEFAULT_WHATSAPP_MESSAGE,
    INVITATION_MESSAGE_VARIABLES,
    renderInvitationMessage,
} from "@/lib/templates/invitation-messages";
import { invitationMessagesSchema } from "@/schema/invitation.schema";
import { formatEventDateTime } from "@/utils/format-date";
import { getAppUrl } from "@/utils/utils";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface SendInvitationsDialogProps {
    invitation: ISendableInvitation;
    whatsappConnected: boolean;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const BATCH_SIZE = 10;

export function SendInvitationsDialog({
    invitation,
    whatsappConnected,
    open,
    onOpenChange,
}: SendInvitationsDialogProps) {
    const [channel, setChannel] = useState<DeliveryChannel>(DeliveryChannel.WHATSAPP);
    const [whatsappMessage, setWhatsappMessage] = useState(invitation.whatsappMessage || DEFAULT_WHATSAPP_MESSAGE);
    const [emailSubject, setEmailSubject] = useState(invitation.emailSubject || DEFAULT_EMAIL_SUBJECT);
    const [emailMessage, setEmailMessage] = useState(invitation.emailMessage || DEFAULT_EMAIL_MESSAGE);
    const [onlyUnsent, setOnlyUnsent] = useState(true);
    const [progress, setProgress] = useState<{ done: number; total: number; sent: number } | null>(null);

    const isSending = progress !== null;
    const isPublished = invitation.status === InvitationStatus.PUBLISHED;
    const isWhatsApp = channel === DeliveryChannel.WHATSAPP;
    const canSend = isPublished && (!isWhatsApp || whatsappConnected) && !isSending;

    const sampleValues = {
        nombre: "Ana",
        evento: invitation.name,
        fecha: formatEventDateTime(invitation.eventDate, invitation.timezone) || "la fecha indicada en la invitación",
        link: `${getAppUrl()}/${invitation.slug}?g=…`,
    };

    const handleSend = async () => {
        const messages = invitationMessagesSchema.safeParse({
            invitationId: invitation.id,
            whatsappMessage,
            emailSubject,
            emailMessage,
        });
        if (!messages.success) {
            toast.error(messages.error.issues[0]?.message || "Revisa los mensajes");
            return;
        }

        setProgress({ done: 0, total: 0, sent: 0 });
        try {
            const saved = await updateInvitationMessages(messages.data);
            if (!saved.ok) {
                toast.error(saved.message);
                return;
            }

            const targets = await getSendingTargets({ invitationId: invitation.id, channel, onlyUnsent });
            if (!targets.ok || !targets.data) {
                toast.error(targets.message);
                return;
            }

            const ids = targets.data.attendanceIds;
            if (ids.length === 0) {
                toast.info(
                    onlyUnsent
                        ? "No hay invitados pendientes de envío por este medio"
                        : `Ningún invitado tiene ${isWhatsApp ? "teléfono" : "correo"}`
                );
                return;
            }

            let sent = 0;
            for (let start = 0; start < ids.length; start += BATCH_SIZE) {
                setProgress({ done: start, total: ids.length, sent });
                const result = await sendInvitations({
                    invitationId: invitation.id,
                    channel,
                    attendanceIds: ids.slice(start, start + BATCH_SIZE),
                });
                if (!result.ok || !result.data) {
                    toast.error(result.message);
                    return;
                }
                sent += result.data.sent;
            }

            const failed = ids.length - sent;
            if (failed === 0) {
                toast.success(`Se enviaron ${sent} invitaciones`);
            } else {
                toast.warning(`Se enviaron ${sent} y ${failed} fallaron. Revisa la columna "Envío".`);
            }
            onOpenChange(false);
        } catch {
            toast.error("Se interrumpió el envío. Revisa la columna \"Envío\" antes de reintentar.");
        } finally {
            setProgress(null);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !isSending && onOpenChange(next)}>
            <DialogContent className="w-[calc(100%-1rem)] sm:max-w-xl max-h-[90dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Enviar invitaciones</DialogTitle>
                    <DialogDescription>
                        Cada invitado recibe su enlace personal para ver la invitación y confirmar.
                    </DialogDescription>
                </DialogHeader>

                {!isPublished && (
                    <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                        <AlertTriangle className="size-4 shrink-0" />
                        Publica tu invitación desde el editor antes de enviarla; si no, el enlace no abrirá.
                    </p>
                )}

                <Tabs
                    value={channel}
                    onValueChange={(value) =>
                        setChannel(value === DeliveryChannel.EMAIL ? DeliveryChannel.EMAIL : DeliveryChannel.WHATSAPP)
                    }
                >
                    <TabsList className="w-full">
                        <TabsTrigger value={DeliveryChannel.WHATSAPP} disabled={isSending}>WhatsApp</TabsTrigger>
                        <TabsTrigger value={DeliveryChannel.EMAIL} disabled={isSending}>Correo</TabsTrigger>
                    </TabsList>

                    <TabsContent value={DeliveryChannel.WHATSAPP} className="space-y-3 pt-3">
                        {!whatsappConnected && (
                            <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                                <AlertTriangle className="size-4 shrink-0" />
                                <span>
                                    Tu WhatsApp no está vinculado.{" "}
                                    <Link href="/whatsapp" className="font-semibold underline">
                                        Vincúlalo aquí
                                    </Link>
                                    .
                                </span>
                            </p>
                        )}
                        <Label htmlFor="whatsapp-message">Mensaje</Label>
                        <Textarea
                            id="whatsapp-message"
                            value={whatsappMessage}
                            onChange={(e) => setWhatsappMessage(e.target.value)}
                            rows={7}
                            disabled={isSending}
                        />
                    </TabsContent>

                    <TabsContent value={DeliveryChannel.EMAIL} className="space-y-3 pt-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="email-subject">Asunto</Label>
                            <Input
                                id="email-subject"
                                value={emailSubject}
                                onChange={(e) => setEmailSubject(e.target.value)}
                                disabled={isSending}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="email-message">Mensaje</Label>
                            <Textarea
                                id="email-message"
                                value={emailMessage}
                                onChange={(e) => setEmailMessage(e.target.value)}
                                rows={6}
                                disabled={isSending}
                            />
                            <p className="text-[11px] text-muted-foreground">
                                El correo incluye un botón con el enlace personal del invitado.
                            </p>
                        </div>
                    </TabsContent>
                </Tabs>

                <p className="text-[11px] text-muted-foreground">
                    Variables disponibles: {INVITATION_MESSAGE_VARIABLES.join(", ")}
                </p>

                <div className="space-y-1">
                    <p className="text-xs font-medium">Vista previa</p>
                    <div className="whitespace-pre-wrap break-words rounded-xl border border-border bg-brand-5/50 p-3 text-xs">
                        {isWhatsApp
                            ? renderInvitationMessage(whatsappMessage, sampleValues)
                            : `${renderInvitationMessage(emailSubject, sampleValues)}\n\n${renderInvitationMessage(emailMessage, sampleValues)}`}
                    </div>
                </div>

                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={onlyUnsent}
                        onChange={(e) => setOnlyUnsent(e.target.checked)}
                        disabled={isSending}
                        className="size-4 accent-primary"
                    />
                    Solo a quienes aún no la han recibido por este medio
                </label>

                {progress && progress.total > 0 && (
                    <div className="space-y-1" aria-live="polite">
                        <progress
                            value={progress.done}
                            max={progress.total}
                            aria-label="Progreso del envío"
                            className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-brand-5 [&::-webkit-progress-value]:bg-primary"
                        />
                        <p className="text-xs text-muted-foreground">
                            Enviando {progress.done} de {progress.total}… No cierres esta ventana.
                        </p>
                    </div>
                )}

                <DialogFooter>
                    <Button type="button" variant="outline" disabled={isSending} onClick={() => onOpenChange(false)} className="cursor-pointer">
                        Cancelar
                    </Button>
                    <Button type="button" disabled={!canSend} onClick={handleSend} className="gap-1.5 cursor-pointer">
                        {isSending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                        Enviar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

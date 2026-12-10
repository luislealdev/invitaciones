"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { WhatsAppSessionStatus } from "@prisma/client";
import { toast } from "sonner";
import { CheckCircle2, Loader2, MessageCircle, Send, Unplug } from "lucide-react";

import {
    disconnectWhatsAppSession,
    getWhatsAppStatus,
    sendWhatsAppTest,
    startWhatsAppSession,
} from "@/actions/whatsapp";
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

type WhatsAppStatusData = Awaited<ReturnType<typeof getWhatsAppStatus>>["data"];

interface WhatsAppConnectClientProps {
    initialStatus: WhatsAppStatusData;
}

const STATUS_LABELS: Record<WhatsAppSessionStatus, string> = {
    STOPPED: "Detenido",
    STARTING: "Iniciando…",
    SCAN_QR_CODE: "Esperando escaneo",
    WORKING: "Conectado",
    FAILED: "Con error",
};

const POLL_MS = 4000;

export function WhatsAppConnectClient({ initialStatus }: WhatsAppConnectClientProps) {
    const [status, setStatus] = useState(initialStatus);
    const [isStarting, setIsStarting] = useState(false);
    const [isDisconnectOpen, setIsDisconnectOpen] = useState(false);
    const [isDisconnecting, setIsDisconnecting] = useState(false);
    const [testPhone, setTestPhone] = useState("");
    const [isSendingTest, setIsSendingTest] = useState(false);

    const isWaiting =
        status?.status === WhatsAppSessionStatus.STARTING ||
        status?.status === WhatsAppSessionStatus.SCAN_QR_CODE;

    // Mientras se espera el escaneo, se consulta el estado (y QR nuevo) periódicamente.
    useEffect(() => {
        if (!isWaiting) return;
        const interval = setInterval(async () => {
            const result = await getWhatsAppStatus().catch(() => null);
            if (result?.ok) {
                setStatus(result.data);
                if (result.data?.status === WhatsAppSessionStatus.WORKING) {
                    toast.success("¡WhatsApp vinculado!");
                }
            }
        }, POLL_MS);
        return () => clearInterval(interval);
    }, [isWaiting]);

    const handleStart = async () => {
        setIsStarting(true);
        try {
            const result = await startWhatsAppSession();
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            setStatus({ status: WhatsAppSessionStatus.STARTING, phoneNumber: null, qrCode: null, isReachable: true });
        } catch {
            toast.error("No se pudo iniciar la vinculación");
        } finally {
            setIsStarting(false);
        }
    };

    const handleDisconnect = async () => {
        setIsDisconnecting(true);
        try {
            const result = await disconnectWhatsAppSession();
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success(result.message);
            setStatus(null);
            setIsDisconnectOpen(false);
        } catch {
            toast.error("No se pudo desvincular tu WhatsApp");
        } finally {
            setIsDisconnecting(false);
        }
    };

    const handleSendTest = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSendingTest(true);
        try {
            const result = await sendWhatsAppTest({ phone: testPhone });
            if (result.ok) toast.success(result.message);
            else toast.error(result.message);
        } catch {
            toast.error("No se pudo enviar el mensaje de prueba");
        } finally {
            setIsSendingTest(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 space-y-6">
            <div className="space-y-1 rounded-2xl border border-border bg-brand-5/70 p-4 sm:p-6">
                <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-bold tracking-tight">
                    <MessageCircle className="size-6" />
                    Mi WhatsApp
                </h1>
                <p className="text-sm text-muted-foreground">
                    Vincula tu número para que las invitaciones salgan desde tu propio WhatsApp.
                </p>
            </div>

            <Card>
                <CardContent className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium">Estado</span>
                        <Badge variant="outline" aria-live="polite">
                            {status ? STATUS_LABELS[status.status] : "Sin vincular"}
                        </Badge>
                    </div>

                    {status && !status.isReachable && (
                        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                            El servidor de WhatsApp no responde en este momento. Intenta de nuevo en unos minutos.
                        </p>
                    )}

                    {(!status ||
                        status.status === WhatsAppSessionStatus.STOPPED ||
                        status.status === WhatsAppSessionStatus.FAILED) && (
                        <div className="space-y-3 text-center">
                            <p className="text-sm text-muted-foreground">
                                Al continuar se mostrará un código QR. Escanéalo desde WhatsApp en tu teléfono:
                                Configuración → Dispositivos vinculados → Vincular un dispositivo.
                            </p>
                            <Button onClick={handleStart} disabled={isStarting} className="gap-1.5 cursor-pointer">
                                {isStarting && <Loader2 className="size-4 animate-spin" />}
                                {status ? "Volver a vincular" : "Vincular mi WhatsApp"}
                            </Button>
                        </div>
                    )}

                    {isWaiting && (
                        <div className="flex flex-col items-center gap-3 text-center">
                            {status?.qrCode ? (
                                <Image
                                    src={status.qrCode}
                                    alt="Código QR para vincular WhatsApp"
                                    width={264}
                                    height={264}
                                    unoptimized
                                    className="rounded-xl border border-border bg-white p-2"
                                />
                            ) : (
                                <div className="flex size-64 items-center justify-center rounded-xl border border-dashed border-border">
                                    <Loader2 className="size-6 animate-spin text-muted-foreground" />
                                </div>
                            )}
                            <p className="text-xs text-muted-foreground">
                                El código se actualiza solo. Esta página detecta cuando termines de escanear.
                            </p>
                        </div>
                    )}

                    {status?.status === WhatsAppSessionStatus.WORKING && (
                        <div className="space-y-5">
                            <p className="flex items-center gap-2 text-sm">
                                <CheckCircle2 className="size-5 text-emerald-600" />
                                Conectado{status.phoneNumber ? ` con +${status.phoneNumber}` : ""}
                            </p>

                            <form onSubmit={handleSendTest} className="space-y-1.5">
                                <Label htmlFor="test-phone">Enviar un mensaje de prueba</Label>
                                <div className="flex gap-2">
                                    <Input
                                        id="test-phone"
                                        type="tel"
                                        value={testPhone}
                                        onChange={(e) => setTestPhone(e.target.value)}
                                        placeholder="461 123 4567"
                                    />
                                    <Button type="submit" variant="secondary" disabled={isSendingTest || !testPhone} className="gap-1.5 shrink-0 cursor-pointer">
                                        {isSendingTest ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                                        Probar
                                    </Button>
                                </div>
                            </form>
                        </div>
                    )}

                    {status && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsDisconnectOpen(true)}
                            className="gap-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                            <Unplug className="size-4" />
                            Desvincular WhatsApp
                        </Button>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isDisconnectOpen} onOpenChange={setIsDisconnectOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>¿Desvincular tu WhatsApp?</DialogTitle>
                        <DialogDescription>
                            Ya no podrás enviar invitaciones por WhatsApp hasta que vuelvas a escanear el código QR.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsDisconnectOpen(false)} className="cursor-pointer">
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={isDisconnecting}
                            onClick={handleDisconnect}
                            className="gap-1.5 cursor-pointer"
                        >
                            {isDisconnecting && <Loader2 className="size-4 animate-spin" />}
                            Desvincular
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

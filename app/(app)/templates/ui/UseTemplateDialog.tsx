"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Calendar, Loader2, Link2 } from "lucide-react";

import { createUpdateInvitation } from "@/actions/invitation";
import { ITemplateExtended } from "@/interfaces";
import { DEFAULT_TIMEZONE } from "@/utils/format-date";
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

interface UseTemplateDialogProps {
    template: ITemplateExtended | null;
    onClose: () => void;
}

interface CreateInvitationFormValues {
    name: string;
    eventDate: string;
}

export function UseTemplateDialog({ template, onClose }: UseTemplateDialogProps) {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<CreateInvitationFormValues>({
        defaultValues: {
            name: "",
            eventDate: "",
        },
    });

    useEffect(() => {
        if (template) {
            reset({
                name: `Mi ${template.name}`,
                eventDate: "",
            });
        }
    }, [template, reset]);

    const onSubmit = async (values: CreateInvitationFormValues) => {
        if (!template || isSubmitting) return;
        setIsSubmitting(true);

        try {
            const res = await createUpdateInvitation({
                templateId: template.id,
                name: values.name.trim(),
                eventType: template.eventType,
                timezone: DEFAULT_TIMEZONE,
                ...(values.eventDate ? { eventDate: values.eventDate } : {}),
            });

            if (!res.ok || !res.data) {
                toast.error(res.message || "No se pudo crear la invitación");
                return;
            }

            toast.success(res.message);
            onClose();
            router.push(`/editor/${res.data.id}`);
        } catch {
            toast.error("Error inesperado al crear la invitación");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog
            open={Boolean(template)}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-md max-h-[90dvh] overflow-y-auto bg-card">
                {template && (
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle>Crear invitación desde plantilla</DialogTitle>
                            <DialogDescription>
                                Se copiarán los {template.blocks.length} bloques de{" "}
                                <span className="font-semibold text-foreground">{template.name}</span>{" "}
                                para que puedas personalizarlos.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="invitation-name">Nombre de tu invitación *</Label>
                                <Input
                                    id="invitation-name"
                                    placeholder="Ej. Cumpleaños #24 de Sofía"
                                    className="h-10"
                                    aria-invalid={Boolean(errors.name)}
                                    {...register("name", {
                                        required: "El nombre es obligatorio",
                                        maxLength: {
                                            value: 100,
                                            message: "Máximo 100 caracteres",
                                        },
                                    })}
                                />
                                {errors.name && (
                                    <p className="text-xs text-destructive">{errors.name.message}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="invitation-date" className="flex items-center gap-1.5">
                                    <Calendar className="size-3.5 text-muted-foreground" />
                                    <span>Fecha y hora del evento (opcional)</span>
                                </Label>
                                <Input
                                    id="invitation-date"
                                    type="datetime-local"
                                    className="w-full min-w-0 h-10"
                                    {...register("eventDate")}
                                />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                disabled={isSubmitting}
                                className="w-full sm:w-auto cursor-pointer"
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full sm:w-auto gap-1.5 cursor-pointer"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" />
                                        <span>Creando...</span>
                                    </>
                                ) : (
                                    <>
                                        <Link2 className="size-4 text-brand-1" />
                                        <span>Crear y abrir editor</span>
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

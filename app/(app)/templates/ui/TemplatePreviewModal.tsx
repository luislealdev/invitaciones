"use client";

import { useState } from "react";
import { Monitor, Smartphone, Link2 } from "lucide-react";

import { ITemplateExtended } from "@/interfaces";
import { EVENT_TYPE_LABELS } from "@/lib/templates/event-labels";
import { InvitationCanvas } from "@/components/invitation-renderer/InvitationCanvas";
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

interface TemplatePreviewModalProps {
    template: ITemplateExtended | null;
    onClose: () => void;
    onSelectTemplate: (template: ITemplateExtended) => void;
}

export function TemplatePreviewModal({
    template,
    onClose,
    onSelectTemplate,
}: TemplatePreviewModalProps) {
    const [viewportMode, setViewportMode] = useState<"mobile" | "desktop">("mobile");

    return (
        <Dialog
            open={Boolean(template)}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DialogContent className="w-[calc(100%-1rem)] sm:w-full sm:max-w-4xl h-[90dvh] flex flex-col gap-0 p-0 overflow-hidden bg-card">
                {template && (
                    <>
                        <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border bg-brand-5/50 shrink-0 pr-12">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="space-y-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                        <DialogTitle className="text-base sm:text-lg font-bold break-words">
                                            {template.name}
                                        </DialogTitle>
                                        <Badge variant="secondary" className="bg-brand-2 text-foreground">
                                            {EVENT_TYPE_LABELS[template.eventType]}
                                        </Badge>
                                    </div>
                                    <DialogDescription className="text-xs">
                                        {template.description || "Vista previa interactiva de la plantilla."}
                                    </DialogDescription>
                                </div>

                                <div className="hidden md:inline-flex items-center rounded-lg border border-border bg-card p-1 gap-1 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setViewportMode("mobile")}
                                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${viewportMode === "mobile"
                                                ? "bg-primary text-primary-foreground"
                                                : "text-muted-foreground hover:text-foreground"
                                            }`}
                                    >
                                        <Smartphone className="size-3.5" />
                                        <span>Móvil</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewportMode("desktop")}
                                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${viewportMode === "desktop"
                                                ? "bg-primary text-primary-foreground"
                                                : "text-muted-foreground hover:text-foreground"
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
                                className={`w-full overflow-hidden rounded-2xl border border-border bg-white shadow-xl transition-all duration-300 ${viewportMode === "mobile" ? "max-w-[390px]" : "max-w-3xl"
                                    }`}
                            >
                                <InvitationCanvas
                                    blocks={template.blocks}
                                    theme={template.theme}
                                    mode="preview"
                                />
                            </div>
                        </div>

                        <DialogFooter className="m-0 px-4 sm:px-6 py-3 border-t border-border bg-card shrink-0 flex-col-reverse sm:flex-row gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                className="w-full sm:w-auto cursor-pointer"
                            >
                                Cerrar
                            </Button>
                            <Button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onSelectTemplate(template);
                                }}
                                className="w-full sm:w-auto gap-1.5 cursor-pointer"
                            >
                                <Link2 className="size-4 text-brand-1" />
                                <span>Usar esta plantilla</span>
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

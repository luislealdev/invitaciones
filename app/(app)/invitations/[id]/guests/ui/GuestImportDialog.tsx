"use client";

import { ChangeEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Loader2 } from "lucide-react";

import { importGuests } from "@/actions/attendance";
import {
    GUEST_TEMPLATE_HEADERS,
    IGuestImportPreview,
    previewFromText,
    previewFromWorksheet,
} from "@/utils/guest-import";
import { ProgressBar } from "@/components/saas/Loaders";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface GuestImportDialogProps {
    invitationId: number;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_GUESTS_PER_IMPORT = 500;
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export function GuestImportDialog({ invitationId, open, onOpenChange }: GuestImportDialogProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<IGuestImportPreview | null>(null);
    const [pasteText, setPasteText] = useState("");
    const [isReading, setIsReading] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen) {
            setPreview(null);
            setPasteText("");
        }
        onOpenChange(nextOpen);
    };

    const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        if (!file.name.toLowerCase().endsWith(".xlsx")) {
            toast.error("Sube un archivo de Excel (.xlsx)");
            return;
        }
        if (file.size > MAX_FILE_BYTES) {
            toast.error("El archivo supera el máximo de 5 MB");
            return;
        }

        setIsReading(true);
        try {
            const { Workbook } = await import("exceljs");
            const workbook = new Workbook();
            await workbook.xlsx.load(await file.arrayBuffer());

            const sheet = workbook.worksheets[0];
            if (!sheet) {
                toast.error("El archivo no tiene hojas");
                return;
            }

            const result = previewFromWorksheet(sheet);
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            setPreview(result.preview);
        } catch (error: unknown) {
            console.error("[GUEST_IMPORT_READ_ERROR]:", error);
            toast.error("No pudimos leer el archivo. Verifica que sea un Excel válido.");
        } finally {
            setIsReading(false);
        }
    };

    const handleDownloadTemplate = async () => {
        try {
            const { Workbook } = await import("exceljs");
            const workbook = new Workbook();
            const sheet = workbook.addWorksheet("Invitados");
            sheet.addRow(GUEST_TEMPLATE_HEADERS).font = { bold: true };
            sheet.addRow(["Ana López", "4611234567", "ana@correo.com", 2]);
            sheet.columns.forEach((column) => {
                column.width = 24;
            });

            const buffer = await workbook.xlsx.writeBuffer();
            const url = URL.createObjectURL(new Blob([buffer], { type: XLSX_MIME }));
            const link = document.createElement("a");
            link.href = url;
            link.download = "plantilla-invitados.xlsx";
            link.click();
            URL.revokeObjectURL(url);
        } catch (error: unknown) {
            console.error("[GUEST_TEMPLATE_DOWNLOAD_ERROR]:", error);
            toast.error("No se pudo generar la plantilla");
        }
    };

    const handleImport = async () => {
        if (!preview || preview.valid.length === 0 || isImporting) return;
        setIsImporting(true);
        try {
            const result = await importGuests({ invitationId, guests: preview.valid });
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success(result.message);
            handleOpenChange(false);
        } catch {
            toast.error("No se pudieron importar los invitados");
        } finally {
            setIsImporting(false);
        }
    };

    const tooMany = (preview?.valid.length ?? 0) > MAX_GUESTS_PER_IMPORT;

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="w-[calc(100%-1rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Importar invitados</DialogTitle>
                    <DialogDescription>
                        Revisaremos la lista antes de guardarla. Los invitados repetidos se omiten.
                    </DialogDescription>
                </DialogHeader>

                <Tabs defaultValue="excel" onValueChange={() => setPreview(null)}>
                    <TabsList className="w-full">
                        <TabsTrigger value="excel">Archivo Excel</TabsTrigger>
                        <TabsTrigger value="paste">Pegar lista</TabsTrigger>
                    </TabsList>

                    <TabsContent value="excel" className="space-y-3 pt-3">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept={`.xlsx,${XLSX_MIME}`}
                            onChange={handleFileChange}
                            className="hidden"
                            tabIndex={-1}
                            aria-hidden="true"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isReading}
                            onClick={() => fileInputRef.current?.click()}
                            className="h-auto w-full flex-col gap-2 border-dashed py-6 cursor-pointer"
                        >
                            {isReading ? (
                                <Loader2 className="size-6 animate-spin" />
                            ) : (
                                <FileSpreadsheet className="size-6" />
                            )}
                            <span>{isReading ? "Leyendo archivo…" : "Elegir archivo .xlsx"}</span>
                        </Button>
                        <p className="text-xs text-muted-foreground">
                            Columnas: {GUEST_TEMPLATE_HEADERS.join(", ")}. Solo el nombre y el teléfono o correo son obligatorios.{" "}
                            <button
                                type="button"
                                onClick={handleDownloadTemplate}
                                className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-2 cursor-pointer"
                            >
                                <Download className="size-3" />
                                Descargar plantilla
                            </button>
                        </p>
                    </TabsContent>

                    <TabsContent value="paste" className="space-y-3 pt-3">
                        <Label htmlFor="guest-list">Un invitado por línea</Label>
                        <Textarea
                            id="guest-list"
                            value={pasteText}
                            onChange={(e) => {
                                setPasteText(e.target.value);
                                setPreview(null);
                            }}
                            rows={7}
                            placeholder={"Ana López, 4611234567, 2\nLuis Pérez, luis@correo.com\n4619876543"}
                            className="font-mono text-xs"
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={!pasteText.trim()}
                            onClick={() => setPreview(previewFromText(pasteText))}
                            className="cursor-pointer"
                        >
                            Revisar lista
                        </Button>
                    </TabsContent>
                </Tabs>

                {preview && (
                    <div className="space-y-2 rounded-xl border border-border bg-brand-5/50 p-3 text-sm" aria-live="polite">
                        <p className="flex items-center gap-1.5 font-medium">
                            <CheckCircle2 className="size-4 text-emerald-600" />
                            {preview.valid.length} {preview.valid.length === 1 ? "invitado listo" : "invitados listos"} para importar
                        </p>
                        {tooMany && (
                            <p className="text-xs text-destructive">
                                Máximo {MAX_GUESTS_PER_IMPORT} invitados por importación. Divide tu archivo.
                            </p>
                        )}
                        {preview.errors.length > 0 && (
                            <div className="space-y-1">
                                <p className="flex items-center gap-1.5 font-medium text-destructive">
                                    <AlertCircle className="size-4" />
                                    {preview.errors.length} {preview.errors.length === 1 ? "fila con error" : "filas con error"} (se omitirán)
                                </p>
                                <ul className="max-h-32 overflow-y-auto pl-6 text-xs text-muted-foreground list-disc">
                                    {preview.errors.slice(0, 20).map((error) => (
                                        <li key={error.line}>
                                            Fila {error.line}: {error.message}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                {(isReading || isImporting) && (
                    <ProgressBar
                        indeterminate
                        label={
                            isReading
                                ? "Leyendo y validando archivo Excel…"
                                : "Importando invitados a tu invitación…"
                        }
                    />
                )}

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} className="cursor-pointer">
                        Cancelar
                    </Button>
                    <Button
                        type="button"
                        disabled={!preview || preview.valid.length === 0 || tooMany || isImporting}
                        onClick={handleImport}
                        className="gap-1.5 cursor-pointer"
                    >
                        {isImporting && <Loader2 className="size-4 animate-spin" />}
                        Importar {preview?.valid.length ? preview.valid.length : ""}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

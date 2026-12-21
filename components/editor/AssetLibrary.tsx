"use client";

import { useState } from "react";
import Image from "next/image";
import { Asset } from "@prisma/client";
import { toast } from "sonner";
import { FolderOpen, Loader2, Music2, X } from "lucide-react";

import { deleteAsset, getPaginatedAssets } from "@/actions/asset";
import { ASSET_UPLOAD_RULES, AssetKind } from "@/schema/asset.schema";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

interface AssetLibraryProps {
    kind: AssetKind;
    value: string;
    onSelect: (url: string) => void;
}

const PAGE_SIZE = 12;

// "Mis archivos": biblioteca del usuario, cargada bajo demanda al abrirla.
export function AssetLibrary({ kind, value, onSelect }: AssetLibraryProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [items, setItems] = useState<Asset[]>([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const loadPage = async (nextPage: number) => {
        setIsLoading(true);
        try {
            const result = await getPaginatedAssets({
                page: nextPage,
                take: PAGE_SIZE,
                assetType: ASSET_UPLOAD_RULES[kind].type,
            });
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            setItems((current) => (nextPage === 1 ? result.data : [...current, ...result.data]));
            setPage(nextPage);
            setTotalPages(result.totalPages);
        } catch {
            toast.error("No se pudieron cargar tus archivos");
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggle = () => {
        if (!isOpen && page === 0) {
            void loadPage(1);
        }
        setIsOpen(!isOpen);
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget || isDeleting) return;
        setIsDeleting(true);
        try {
            const result = await deleteAsset(deleteTarget.id);
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success(result.message);
            setItems((current) => current.filter((item) => item.id !== deleteTarget.id));
            if (value === deleteTarget.url) onSelect("");
            setDeleteTarget(null);
        } catch {
            toast.error("No se pudo eliminar el archivo");
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="space-y-2">
            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleToggle}
                aria-expanded={isOpen}
                className="w-full justify-start gap-1.5 text-xs cursor-pointer"
            >
                <FolderOpen className="size-3.5" />
                <span>{isOpen ? "Ocultar mis archivos" : "Mis archivos"}</span>
            </Button>

            {isOpen && (
                <div className="space-y-2 rounded-lg border border-border bg-brand-5/40 p-2">
                    {items.length === 0 && !isLoading && (
                        <p className="py-3 text-center text-[11px] text-muted-foreground">
                            Aún no has subido {kind === "image" ? "imágenes" : "audios"}.
                        </p>
                    )}

                    {isLoading && items.length === 0 ? (
                        kind === "image" ? (
                            <div className="grid grid-cols-4 gap-1.5" role="status" aria-label="Cargando imágenes">
                                {Array.from({ length: 8 }, (_, index) => (
                                    <Skeleton key={index} className="aspect-square w-full rounded-lg bg-brand-4/60" />
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-1.5" role="status" aria-label="Cargando audios">
                                {Array.from({ length: 3 }, (_, index) => (
                                    <Skeleton key={index} className="h-9 w-full rounded-lg bg-brand-4/60" />
                                ))}
                            </div>
                        )
                    ) : (
                    <div className={kind === "image" ? "grid grid-cols-4 gap-1.5" : "flex flex-col gap-1.5"}>
                        {items.map((asset) => {
                            const isSelected = value === asset.url;
                            const fileName = asset.publicId.split("/").pop();
                            return (
                                <div key={asset.id} className="group relative">
                                    <button
                                        type="button"
                                        onClick={() => onSelect(asset.url)}
                                        title={fileName}
                                        className={`w-full overflow-hidden rounded-lg border bg-card transition cursor-pointer ${
                                            isSelected
                                                ? "border-primary ring-2 ring-brand-1"
                                                : "border-border hover:border-foreground/40"
                                        } ${kind === "image" ? "aspect-square" : "flex items-center gap-1.5 px-2.5 py-1.5 pr-8 text-left text-[11px]"}`}
                                    >
                                        {kind === "image" ? (
                                            <Image
                                                src={asset.url}
                                                alt={fileName ?? "Imagen subida"}
                                                width={80}
                                                height={80}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <>
                                                <Music2 className="size-3 shrink-0" />
                                                <span className="truncate">{fileName}.{asset.format}</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteTarget(asset)}
                                        aria-label="Eliminar archivo"
                                        className="absolute right-1 top-1 rounded-full bg-neutral-900/75 p-0.5 text-white opacity-100 sm:opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                    )}

                    {isLoading && items.length > 0 && (
                        <Loader2 className="mx-auto size-4 animate-spin text-muted-foreground" />
                    )}

                    {!isLoading && page < totalPages && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => loadPage(page + 1)}
                            className="w-full text-xs cursor-pointer"
                        >
                            Cargar más
                        </Button>
                    )}
                </div>
            )}

            <Dialog
                open={Boolean(deleteTarget)}
                onOpenChange={(open) => {
                    if (!open) setDeleteTarget(null);
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>¿Eliminar este archivo?</DialogTitle>
                        <DialogDescription>
                            Se borrará de tu biblioteca. Si alguna invitación lo usa, dejará de verse ahí.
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
                            Eliminar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

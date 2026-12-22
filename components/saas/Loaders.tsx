import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { BrandLogo } from "./BrandLogo";

interface BrandPulseLoaderProps {
    label?: string;
    fullScreen?: boolean;
    className?: string;
}

export function BrandPulseLoader({
    label = "Cargando…",
    fullScreen = false,
    className,
}: BrandPulseLoaderProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                "flex w-full flex-col items-center justify-center gap-5 bg-background px-6 py-12 text-center",
                fullScreen && "min-h-dvh",
                className
            )}
        >
            <div className="relative flex size-24 items-center justify-center">
                <span
                    aria-hidden="true"
                    className="absolute inset-1 rounded-3xl bg-brand-2/50 animate-ping"
                />
                <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-3xl border border-brand-1/60 bg-brand-5/80 animate-pulse"
                />
                <BrandLogo size={48} className="relative z-10 size-12" priority />
            </div>

            <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{label}</p>
            </div>
        </div>
    );
}

export function WorkspaceHeaderSkeleton() {
    return (
        <header
            aria-hidden="true"
            className="sticky top-0 z-30 w-full shrink-0 border-b border-border bg-card/95 backdrop-blur-md"
        >
            <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
                <div className="flex items-center gap-6 min-w-0">
                    <div className="flex items-center gap-2 shrink-0">
                        <Skeleton className="size-8 rounded-lg bg-brand-4/70" />
                        <Skeleton className="h-5 w-24 rounded-md" />
                    </div>

                    <div className="hidden md:flex items-center gap-2">
                        <Skeleton className="h-8 w-24 rounded-lg" />
                        <Skeleton className="h-8 w-32 rounded-lg" />
                        <Skeleton className="h-8 w-20 rounded-lg" />
                        <Skeleton className="h-8 w-28 rounded-lg" />
                    </div>
                </div>

                <div className="hidden md:flex items-center gap-2.5 shrink-0">
                    <Skeleton className="h-7 w-28 rounded-full" />
                    <Skeleton className="h-8 w-20 rounded-lg" />
                </div>

                <div className="flex md:hidden items-center shrink-0">
                    <Skeleton className="size-8 rounded-lg" />
                </div>
            </div>
        </header>
    );
}

interface CardsGridPageSkeletonProps {
    showFilterSelect?: boolean;
    cardCount?: number;
}

export function CardsGridPageSkeleton({
    showFilterSelect = false,
    cardCount = 6,
}: CardsGridPageSkeletonProps) {
    const cards = Array.from({ length: cardCount }, (_, index) => index);

    return (
        <div className="min-h-dvh bg-background">
            <WorkspaceHeaderSkeleton />

            <main
                role="status"
                aria-live="polite"
                aria-label="Cargando contenido"
                className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6"
            >
                <div className="flex flex-col gap-4 rounded-2xl border border-border bg-brand-5/50 p-4 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-2.5 flex-1 max-w-xl">
                        <Skeleton className="h-5 w-36 rounded-full bg-brand-2/60" />
                        <Skeleton className="h-8 w-3/4 rounded-lg bg-brand-4/70" />
                        <Skeleton className="h-4 w-full rounded-md bg-brand-4/50" />
                    </div>
                    <Skeleton className="h-9 w-full sm:w-44 rounded-lg bg-brand-4/70 shrink-0" />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Skeleton className="h-10 w-full sm:max-w-sm rounded-lg bg-brand-4/50" />
                    <div className="flex items-center gap-3">
                        {showFilterSelect && (
                            <Skeleton className="h-10 w-44 rounded-lg bg-brand-4/50" />
                        )}
                        <Skeleton className="h-4 w-20 rounded-md" />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {cards.map((index) => (
                        <div
                            key={index}
                            className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <Skeleton className="aspect-[16/10] w-full rounded-none bg-brand-5" />
                            <div className="space-y-3 p-4">
                                <div className="space-y-1.5">
                                    <Skeleton className="h-5 w-2/3 bg-brand-4/70" />
                                    <Skeleton className="h-3.5 w-full" />
                                    <Skeleton className="h-3.5 w-4/5" />
                                </div>
                                <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                                    <Skeleton className="h-8 flex-1 rounded-lg bg-brand-4/60" />
                                    <Skeleton className="h-8 flex-1 rounded-lg" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </main>
        </div>
    );
}

export function EditorPageSkeleton() {
    const blocks = Array.from({ length: 6 }, (_, index) => index);

    return (
        <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col bg-background">
            <WorkspaceHeaderSkeleton />

            <div
                role="status"
                aria-live="polite"
                aria-label="Cargando editor"
                className="flex flex-1 flex-col min-h-0"
            >
                {/* Toolbar skeleton */}
                <div className="border-b border-border bg-card/95 px-3 py-2.5 sm:px-6 shrink-0">
                    <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Skeleton className="h-8 w-8 sm:w-20 rounded-lg shrink-0" />
                            <Skeleton className="h-8 max-w-xs flex-1 rounded-lg bg-brand-4/60" />
                            <Skeleton className="hidden sm:block h-5 w-20 rounded-full bg-brand-2/60 shrink-0" />
                        </div>
                        <div className="hidden md:flex items-center gap-1 rounded-lg border border-border p-0.5">
                            <Skeleton className="h-7 w-7 rounded-md" />
                            <Skeleton className="h-7 w-7 rounded-md" />
                            <Skeleton className="h-7 w-7 rounded-md" />
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <Skeleton className="h-8 w-8 sm:w-24 rounded-lg" />
                            <Skeleton className="h-8 w-20 sm:w-24 rounded-lg bg-brand-4/70" />
                        </div>
                    </div>
                </div>

                {/* 3-column workspace skeleton */}
                <div className="flex-1 min-h-0 lg:grid lg:grid-cols-[260px_minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)]">
                    {/* Left blocks sidebar */}
                    <aside className="hidden lg:flex flex-col border-r border-border bg-card p-3 space-y-2.5 overflow-hidden">
                        <div className="flex items-center justify-between pb-2 border-b border-border">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-7 w-16 rounded-lg bg-brand-4/60" />
                        </div>
                        {blocks.map((index) => (
                            <div
                                key={index}
                                className="flex items-center gap-2.5 rounded-xl border border-border bg-brand-5/40 p-2.5"
                            >
                                <Skeleton className="size-8 rounded-lg bg-brand-4/60 shrink-0" />
                                <div className="space-y-1.5 flex-1">
                                    <Skeleton className="h-3.5 w-3/4 bg-brand-4/70" />
                                    <Skeleton className="h-2.5 w-1/2" />
                                </div>
                            </div>
                        ))}
                    </aside>

                    {/* Center canvas */}
                    <main className="flex-1 bg-brand-5/40 p-4 sm:p-8 flex justify-center overflow-hidden">
                        <div className="w-full max-w-[390px] rounded-2xl border border-border bg-card shadow-sm overflow-hidden space-y-5 pb-8 self-start">
                            <Skeleton className="aspect-[4/5] w-full rounded-none bg-brand-5" />
                            <div className="px-6 space-y-3 text-center flex flex-col items-center">
                                <Skeleton className="h-6 w-2/3 bg-brand-4/70" />
                                <Skeleton className="h-4 w-4/5" />
                                <div className="grid grid-cols-4 gap-2 w-full pt-2">
                                    <Skeleton className="h-14 rounded-xl bg-brand-5" />
                                    <Skeleton className="h-14 rounded-xl bg-brand-5" />
                                    <Skeleton className="h-14 rounded-xl bg-brand-5" />
                                    <Skeleton className="h-14 rounded-xl bg-brand-5" />
                                </div>
                            </div>
                            <div className="px-6 space-y-2.5">
                                <Skeleton className="h-24 w-full rounded-xl bg-brand-5/70" />
                                <Skeleton className="h-10 w-full rounded-lg bg-brand-4/60" />
                            </div>
                        </div>
                    </main>

                    {/* Right properties sidebar */}
                    <aside className="hidden lg:flex flex-col border-l border-border bg-card p-3 space-y-4 overflow-hidden">
                        <div className="grid grid-cols-2 gap-1 rounded-lg bg-brand-5 p-1">
                            <Skeleton className="h-7 rounded-md bg-card" />
                            <Skeleton className="h-7 rounded-md bg-brand-4/40" />
                        </div>
                        <div className="space-y-3 pt-1">
                            <div className="space-y-1.5">
                                <Skeleton className="h-3.5 w-24" />
                                <Skeleton className="h-9 w-full rounded-lg" />
                            </div>
                            <div className="space-y-1.5">
                                <Skeleton className="h-3.5 w-20" />
                                <Skeleton className="h-24 w-full rounded-lg" />
                            </div>
                            <div className="space-y-1.5">
                                <Skeleton className="h-3.5 w-28" />
                                <Skeleton className="h-9 w-full rounded-lg" />
                            </div>
                            <div className="grid grid-cols-2 gap-2 pt-2">
                                <Skeleton className="h-9 rounded-lg bg-brand-4/60" />
                                <Skeleton className="h-9 rounded-lg" />
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}

interface TableListPageSkeletonProps {
    statsCount?: number;
    rowsCount?: number;
}

export function TableListPageSkeleton({
    statsCount = 3,
    rowsCount = 6,
}: TableListPageSkeletonProps) {
    const stats = Array.from({ length: statsCount }, (_, index) => index);
    const rows = Array.from({ length: rowsCount }, (_, index) => index);
    const statsGridClass =
        statsCount >= 4
            ? "grid grid-cols-2 gap-3 sm:grid-cols-4"
            : "grid grid-cols-2 gap-3 sm:grid-cols-3";

    return (
        <div className="min-h-dvh bg-background">
            <WorkspaceHeaderSkeleton />

            <main
                role="status"
                aria-live="polite"
                aria-label="Cargando registros"
                className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6"
            >
                {/* Header & breadcrumb banner */}
                <div className="flex flex-col gap-4 rounded-2xl border border-border bg-brand-5/50 p-4 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-2.5 flex-1 max-w-xl">
                        <Skeleton className="h-4 w-32 rounded-md" />
                        <Skeleton className="h-8 w-2/3 rounded-lg bg-brand-4/70" />
                        <Skeleton className="h-4 w-full rounded-md bg-brand-4/50" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Skeleton className="h-9 w-28 rounded-lg" />
                        <Skeleton className="h-9 w-36 rounded-lg bg-brand-4/70" />
                    </div>
                </div>

                {/* Stats */}
                <div className={statsGridClass}>
                    {stats.map((index) => (
                        <div
                            key={index}
                            className="rounded-xl border border-border bg-card p-4 space-y-2"
                        >
                            <Skeleton className="h-3.5 w-20" />
                            <Skeleton className="h-7 w-14 bg-brand-4/70" />
                        </div>
                    ))}
                </div>

                {/* Search / filter bar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Skeleton className="h-10 w-full sm:max-w-sm rounded-lg bg-brand-4/50" />
                    <Skeleton className="h-10 w-full sm:w-44 rounded-lg bg-brand-4/50" />
                </div>

                {/* Desktop table skeleton */}
                <div className="hidden md:block overflow-hidden rounded-xl border border-border bg-card">
                    <div className="grid grid-cols-5 gap-4 border-b border-border bg-brand-5/40 px-4 py-3">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-16 justify-self-end" />
                    </div>
                    {rows.map((index) => (
                        <div
                            key={index}
                            className="grid grid-cols-5 items-center gap-4 border-b border-border/60 px-4 py-3.5 last:border-b-0"
                        >
                            <div className="space-y-1.5">
                                <Skeleton className="h-4 w-3/4 bg-brand-4/70" />
                                <Skeleton className="h-3 w-1/2" />
                            </div>
                            <Skeleton className="h-4 w-2/3" />
                            <Skeleton className="h-6 w-20 rounded-full bg-brand-2/50" />
                            <Skeleton className="h-4 w-24" />
                            <div className="flex justify-end gap-1.5">
                                <Skeleton className="size-8 rounded-lg" />
                                <Skeleton className="size-8 rounded-lg" />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Mobile cards skeleton */}
                <div className="space-y-3 md:hidden">
                    {rows.slice(0, 4).map((index) => (
                        <div
                            key={index}
                            className="rounded-xl border border-border bg-card p-4 space-y-3"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1.5 flex-1">
                                    <Skeleton className="h-4 w-2/3 bg-brand-4/70" />
                                    <Skeleton className="h-3 w-1/2" />
                                </div>
                                <Skeleton className="h-6 w-20 rounded-full bg-brand-2/50 shrink-0" />
                            </div>
                            <Skeleton className="h-3.5 w-4/5" />
                            <div className="flex gap-2 pt-1">
                                <Skeleton className="h-8 flex-1 rounded-lg" />
                                <Skeleton className="h-8 w-8 rounded-lg" />
                            </div>
                        </div>
                    ))}
                </div>
            </main>
        </div>
    );
}

interface WhatsAppQrPlaceholderProps {
    label?: string;
}

export function WhatsAppQrPlaceholder({
    label = "Generando código QR…",
}: WhatsAppQrPlaceholderProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className="flex size-64 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-5"
        >
            <div className="relative grid size-40 grid-cols-5 grid-rows-5 gap-1.5 rounded-xl border border-border/80 bg-brand-5/40 p-2.5">
                {/* Corner finder 1 */}
                <Skeleton className="col-span-2 row-span-2 rounded-md bg-brand-4/80" />
                <Skeleton className="rounded-sm bg-brand-5" />
                {/* Corner finder 2 */}
                <Skeleton className="col-span-2 row-span-2 rounded-md bg-brand-4/80" />
                <Skeleton className="rounded-sm bg-brand-4/60" />
                {/* Middle row */}
                <Skeleton className="rounded-sm bg-brand-5" />
                <Skeleton className="rounded-sm bg-brand-4/50" />
                <Skeleton className="rounded-sm bg-brand-2/70" />
                <Skeleton className="rounded-sm bg-brand-4/50" />
                <Skeleton className="rounded-sm bg-brand-5" />
                {/* Corner finder 3 */}
                <Skeleton className="col-span-2 row-span-2 rounded-md bg-brand-4/80" />
                <Skeleton className="rounded-sm bg-brand-4/50" />
                <Skeleton className="rounded-sm bg-brand-5" />
                <Skeleton className="rounded-sm bg-brand-4/70" />
                <Skeleton className="rounded-sm bg-brand-4/50" />
                <Skeleton className="rounded-sm bg-brand-5" />
                <Skeleton className="rounded-sm bg-brand-4/60" />

                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-card shadow-xs">
                        <BrandLogo size={28} className="size-7 opacity-90" />
                    </div>
                </div>
            </div>

            <p className="text-xs font-medium text-muted-foreground">{label}</p>
        </div>
    );
}

export function WhatsAppConnectSkeleton() {
    return (
        <div className="min-h-dvh bg-background">
            <WorkspaceHeaderSkeleton />

            <main
                role="status"
                aria-live="polite"
                aria-label="Cargando conexión de WhatsApp"
                className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 space-y-6"
            >
                <div className="space-y-2 rounded-2xl border border-border bg-brand-5/50 p-4 sm:p-6">
                    <Skeleton className="h-7 w-44 bg-brand-4/70" />
                    <Skeleton className="h-4 w-4/5 bg-brand-4/50" />
                </div>

                <div className="rounded-xl border border-border bg-card p-6 space-y-5">
                    <div className="flex items-center justify-between gap-2">
                        <Skeleton className="h-4 w-16" />
                        <Skeleton className="h-6 w-28 rounded-full bg-brand-2/50" />
                    </div>

                    <div className="flex flex-col items-center gap-3 py-2">
                        <WhatsAppQrPlaceholder label="Consultando estado de WhatsApp…" />
                        <Skeleton className="h-3.5 w-64 max-w-full" />
                    </div>
                </div>
            </main>
        </div>
    );
}

interface FilterTransitionBarProps {
    isPending: boolean;
    label?: string;
    className?: string;
}

export function FilterTransitionBar({
    isPending,
    label = "Actualizando resultados…",
    className,
}: FilterTransitionBarProps) {
    return (
        <div
            role={isPending ? "status" : undefined}
            aria-live={isPending ? "polite" : undefined}
            className={cn(
                "h-1 w-full overflow-hidden rounded-full transition-opacity",
                isPending ? "bg-brand-5 opacity-100" : "opacity-0",
                className
            )}
        >
            {isPending && (
                <>
                    <div className="h-full w-full bg-gradient-to-r from-primary via-brand-1 to-primary animate-pulse" />
                    <span className="sr-only">{label}</span>
                </>
            )}
        </div>
    );
}

interface ProgressBarProps {
    value?: number;
    max?: number;
    label?: string;
    indeterminate?: boolean;
    className?: string;
}

export function ProgressBar({
    value = 0,
    max = 100,
    label,
    indeterminate = false,
    className,
}: ProgressBarProps) {
    const isDeterminate = !indeterminate && max > 0;
    const safeValue = isDeterminate ? Math.min(Math.max(0, value), max) : 0;
    const percent = isDeterminate ? Math.round((safeValue / max) * 100) : 0;

    return (
        <div className={cn("space-y-1.5", className)} role="status" aria-live="polite">
            {(label || isDeterminate) && (
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{label}</span>
                    {isDeterminate && (
                        <span className="font-semibold tabular-nums text-foreground">
                            {percent}%
                        </span>
                    )}
                </div>
            )}

            {isDeterminate ? (
                <progress
                    value={safeValue}
                    max={max}
                    aria-label={label || "Progreso"}
                    className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-brand-5 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
                />
            ) : (
                <div className="h-2 w-full overflow-hidden rounded-full bg-brand-5">
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-primary/35 via-primary to-brand-1 animate-pulse" />
                </div>
            )}
        </div>
    );
}

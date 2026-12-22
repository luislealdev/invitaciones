import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { BrandLogo } from "@/components/saas/BrandLogo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
    title: "No encontrado | Invitta.Link",
};

export default function NotFound() {
    return (
        <main className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-background px-6 py-8 sm:px-10 sm:py-10 text-foreground">
            {/* Marco sutil de papelería */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 sm:inset-6 rounded-3xl border border-border/60"
            />

            {/* Firma superior silenciosa */}
            <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
                <div className="flex items-center gap-2">
                    <BrandLogo size={26} className="size-6.5" priority />
                    <span className="text-sm font-semibold tracking-tight text-foreground/85">
                        Invitta.Link
                    </span>
                </div>

                <span className="font-mono text-xs tracking-[0.25em] text-muted-foreground/70">
                    404
                </span>
            </div>

            {/* Escenario central asimétrico */}
            <div className="relative z-10 mx-auto my-auto grid w-full max-w-4xl grid-cols-1 items-center gap-12 py-10 lg:grid-cols-2 lg:gap-16">
                {/* Escultura de sobre abierto */}
                <div
                    aria-hidden="true"
                    className="group relative mx-auto w-full max-w-[290px] sm:max-w-[320px]"
                >
                    <div className="relative aspect-[320/270] w-full">
                        {/* Capa 1: Interior y solapa trasera abierta */}
                        <svg
                            viewBox="0 0 320 270"
                            fill="none"
                            className="absolute inset-0 z-0 h-full w-full"
                        >
                            <path
                                d="M 16 104 Q 16 96 23 91 L 148 16 Q 160 8 172 16 L 297 91 Q 304 96 304 104 L 304 246 Q 304 262 288 262 L 32 262 Q 16 262 16 246 Z"
                                fill="#0c2420"
                            />
                            <path
                                d="M 28 99 L 152 24 Q 160 19 168 24 L 292 99 Z"
                                fill="#163a35"
                            />
                        </svg>

                        {/* Capa 2: Tarjeta de invitación en blanco asomando */}
                        <div className="absolute inset-x-7 top-5 bottom-12 z-10 -rotate-2 overflow-hidden rounded-xl border border-border/90 bg-card shadow-[0_12px_28px_-10px_rgba(16,46,42,0.2)] transition-transform duration-500 ease-out group-hover:-translate-y-4 group-hover:rotate-0">
                            {/* Esquina doblada en menta fiel al icono iL */}
                            <svg
                                viewBox="0 0 28 28"
                                fill="none"
                                className="pointer-events-none absolute -right-px -top-px size-7"
                            >
                                <path d="M 0 0 H 28 V 28 Z" fill="#f6f6ec" />
                                <path
                                    d="M 0 0 V 20 Q 0 28 8 28 H 28 Z"
                                    fill="#a9e4cf"
                                />
                            </svg>

                            <div className="space-y-3 px-5 pt-5">
                                <div className="flex items-center gap-2">
                                    <span className="size-1.5 rounded-full bg-brand-1" />
                                    <span className="font-serif italic text-xl leading-none text-primary/35">
                                        404
                                    </span>
                                </div>
                                <div className="space-y-2 pt-1">
                                    <div className="h-1.5 w-3/4 rounded-full bg-brand-5" />
                                    <div className="h-1.5 w-1/2 rounded-full bg-brand-5/80" />
                                    <div className="mt-3 h-px w-full bg-border/60" />
                                </div>
                            </div>
                        </div>

                        {/* Capa 3: Bolsillo frontal del sobre */}
                        <svg
                            viewBox="0 0 320 270"
                            fill="none"
                            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                        >
                            <defs>
                                <clipPath id="invitta-envelope-pocket">
                                    <rect
                                        x="16"
                                        y="102"
                                        width="288"
                                        height="160"
                                        rx="18"
                                    />
                                </clipPath>
                            </defs>
                            <g clipPath="url(#invitta-envelope-pocket)">
                                <path
                                    d="M 16 102 L 160 186 L 16 262 Z"
                                    fill="#102e2a"
                                />
                                <path
                                    d="M 304 102 L 160 186 L 304 262 Z"
                                    fill="#102e2a"
                                />
                                <path
                                    d="M 16 262 L 146 176 Q 160 167 174 176 L 304 262 Z"
                                    fill="#153b36"
                                />
                                <path
                                    d="M 16 102 L 160 186 L 304 102"
                                    fill="none"
                                    stroke="#a9e4cf"
                                    strokeOpacity="0.28"
                                    strokeWidth="1.25"
                                />
                                <path
                                    d="M 16 262 L 146 176 Q 160 167 174 176 L 304 262"
                                    fill="none"
                                    stroke="#a9e4cf"
                                    strokeOpacity="0.18"
                                    strokeWidth="1"
                                />
                            </g>
                        </svg>

                        {/* Capa 4: Sello iL */}
                        <div className="pointer-events-none absolute left-1/2 top-[65%] z-30 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-primary p-1.5 shadow-md ring-1 ring-brand-2/30">
                            <BrandLogo size={32} className="size-8" priority />
                        </div>
                    </div>

                    {/* Sombra suave de apoyo */}
                    <div className="mx-auto mt-2 h-4 w-3/4 rounded-full bg-primary/12 blur-lg transition-transform duration-500 group-hover:scale-95" />
                </div>

                {/* Texto editorial y único botón */}
                <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
                    <h1 className="font-serif text-4xl sm:text-5xl leading-[1.08] tracking-tight">
                        <span className="block italic font-normal text-foreground/75">
                            Este sobre
                        </span>
                        <span className="block font-bold text-primary">
                            está vacío.
                        </span>
                    </h1>

                    <p className="mt-5 max-w-sm text-sm sm:text-[15px] leading-relaxed text-muted-foreground">
                        El enlace que abriste no corresponde a ninguna invitación activa o la dirección ya no existe.
                    </p>

                    <div className="mt-8">
                        <Button
                            render={<Link href="/" />}
                            size="lg"
                            className="group/btn h-11 rounded-full px-7 gap-2.5 text-sm font-medium shadow-sm cursor-pointer"
                        >
                            <ArrowLeft className="size-4 transition-transform duration-200 group-hover/btn:-translate-x-0.5" />
                            <span>Volver al inicio</span>
                        </Button>
                    </div>
                </div>
            </div>

            {/* Balance vertical inferior */}
            <div aria-hidden="true" className="h-4" />
        </main>
    );
}

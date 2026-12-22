"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { BlockType } from "@prisma/client";
import {
    CakeSlice,
    ChevronDown,
    Clock3,
    ExternalLink,
    Link2,
    MapPin,
    Martini,
    MoonStar,
    Music2,
    Wine,
} from "lucide-react";

import { IItineraryItem, IRenderableBlock, IRsvpGuest, ITemplateTheme } from "@/interfaces";
import { DEFAULT_TIMEZONE, parseDateTimeInTimeZone } from "@/utils/format-date";
import {
    parseAttendanceContent,
    parseCountdownContent,
    parseDressCodeContent,
    parseFooterContent,
    parseGalleryContent,
    parseGiftsContent,
    parseHeroContent,
    parseItineraryContent,
    parseLocationContent,
    parseTextContent,
} from "./block-parsers";
import { RsvpForm } from "./RsvpForm";

interface BlockRendererProps {
    block: IRenderableBlock;
    theme: ITemplateTheme;
    timezone?: string;
    // Solo en la invitación pública abierta desde el enlace personal del invitado.
    rsvp?: IRsvpGuest;
}

interface ThemeVisualTokens {
    card: string;
    softBox: string;
    titleText: string;
    bodyText: string;
    mutedText: string;
    accentText: string;
    accentLine: string;
    badgeBg: string;
    primaryBtn: string;
    secondaryBtn: string;
    iconBox: string;
    ctaBox: string;
    ctaButton: string;
    highlightCard: string;
    dotDefault: string;
    dotHighlight: string;
    timelineLine: string;
    giftBox: string;
    giftTitle: string;
    giftText: string;
    displayFontClass: string;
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

const getThemeTokens = (theme: ITemplateTheme): ThemeVisualTokens => {
    const displayFontClass = getDisplayFontClass(theme.fontDisplay);

    switch (theme.preset) {
        case "invitta":
            return {
                card: "bg-card/95 border border-border text-foreground",
                softBox: "bg-brand-5/80 border border-border",
                titleText: "text-foreground",
                bodyText: "text-muted-foreground",
                mutedText: "text-muted-foreground",
                accentText: "text-primary",
                accentLine: "bg-primary",
                badgeBg: "bg-brand-2 text-foreground border border-border",
                primaryBtn: "bg-primary text-primary-foreground",
                secondaryBtn: "border border-border bg-card text-foreground",
                iconBox: "bg-brand-2/60 text-foreground border-border",
                ctaBox: "bg-primary text-primary-foreground border border-primary",
                ctaButton: "bg-brand-2 text-foreground",
                highlightCard: "bg-primary text-primary-foreground border border-primary",
                dotDefault: "bg-card border-primary",
                dotHighlight: "bg-brand-1 border-primary",
                timelineLine: "before:bg-gradient-to-b before:from-brand-2 before:via-primary/40 before:to-brand-2",
                giftBox: "bg-brand-2/40 border border-border text-foreground",
                giftTitle: "text-foreground",
                giftText: "text-muted-foreground",
                displayFontClass,
            };
        case "editorial":
            return {
                card: "bg-white border border-stone-200 text-stone-900",
                softBox: "bg-stone-100/80 border border-stone-200",
                titleText: "text-stone-900",
                bodyText: "text-stone-600",
                mutedText: "text-stone-500",
                accentText: "text-stone-800",
                accentLine: "bg-stone-400",
                badgeBg: "bg-stone-200 text-stone-900 border border-stone-300",
                primaryBtn: "bg-stone-900 text-stone-50",
                secondaryBtn: "border border-stone-300 bg-white text-stone-900",
                iconBox: "bg-stone-100 text-stone-700 border-stone-200",
                ctaBox: "bg-stone-900 text-stone-50 border border-stone-800",
                ctaButton: "bg-white text-stone-900",
                highlightCard: "bg-stone-900 text-stone-50 border border-stone-800",
                dotDefault: "bg-white border-stone-400",
                dotHighlight: "bg-stone-900 border-stone-300",
                timelineLine: "before:bg-stone-300",
                giftBox: "bg-stone-100 border border-stone-300 text-stone-900",
                giftTitle: "text-stone-900",
                giftText: "text-stone-600",
                displayFontClass,
            };
        case "midnight":
            return {
                card: "bg-neutral-900/95 border border-neutral-800 text-neutral-100",
                softBox: "bg-neutral-800/80 border border-neutral-700",
                titleText: "text-white",
                bodyText: "text-neutral-300",
                mutedText: "text-neutral-400",
                accentText: "text-brand-2",
                accentLine: "bg-brand-2",
                badgeBg: "bg-brand-2/20 text-brand-2 border border-brand-2/40",
                primaryBtn: "bg-brand-2 text-neutral-950",
                secondaryBtn: "border border-neutral-700 bg-neutral-900 text-neutral-100",
                iconBox: "bg-neutral-800 text-brand-2 border-neutral-700",
                ctaBox: "bg-neutral-900 text-white border border-brand-2/40",
                ctaButton: "bg-brand-2 text-neutral-950",
                highlightCard: "bg-neutral-800 text-white border border-brand-2/40",
                dotDefault: "bg-neutral-900 border-brand-2",
                dotHighlight: "bg-brand-2 border-white",
                timelineLine: "before:bg-neutral-700",
                giftBox: "bg-neutral-900 border border-brand-2/30 text-neutral-100",
                giftTitle: "text-white",
                giftText: "text-neutral-300",
                displayFontClass,
            };
        default:
            return {
                card: "bg-white/90 border border-neutral-200/90 text-neutral-900",
                softBox: "bg-[#faf6f0] border border-stone-200",
                titleText: "text-neutral-900",
                bodyText: "text-neutral-600",
                mutedText: "text-neutral-500",
                accentText: "text-pink-600",
                accentLine: "bg-pink-400",
                badgeBg: "bg-pink-100/80 text-pink-900 border border-pink-200",
                primaryBtn: "bg-neutral-950 text-amber-50",
                secondaryBtn: "border border-neutral-300 bg-white/90 text-neutral-800",
                iconBox: "bg-pink-50 text-pink-600 border-pink-200/60",
                ctaBox: "bg-neutral-950 text-amber-50 border border-neutral-800",
                ctaButton: "bg-pink-500 text-white",
                highlightCard: "bg-gradient-to-br from-[#1c1917] to-[#292524] text-amber-50 border border-stone-800",
                dotDefault: "bg-white border-pink-400",
                dotHighlight: "bg-neutral-950 border-amber-300",
                timelineLine: "before:bg-gradient-to-b before:from-pink-300 before:via-amber-300 before:to-pink-400",
                giftBox: "bg-gradient-to-br from-[#fef3c7] to-[#fef08a]/60 border border-amber-300/80 text-[#78350f]",
                giftTitle: "text-amber-950",
                giftText: "text-amber-900/90",
                displayFontClass,
            };
    }
};

function ItineraryIcon({ iconType }: { iconType?: IItineraryItem["iconType"] }) {
    switch (iconType) {
        case "toast":
            return <Wine className="size-5" />;
        case "music":
            return <Music2 className="size-5" />;
        case "cake":
            return <CakeSlice className="size-5" />;
        default:
            return <MoonStar className="size-5" />;
    }
}

function CountdownWidget({
    targetDate,
    label,
    timezone,
    tokens,
}: {
    targetDate: string;
    label: string;
    timezone: string;
    tokens: ThemeVisualTokens;
}) {
    const [timeLeft, setTimeLeft] = useState({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
    });

    useEffect(() => {
        const parsedTarget = parseDateTimeInTimeZone(targetDate, timezone);
        if (!parsedTarget) return;

        const update = () => {
            const diff = parsedTarget.getTime() - Date.now();
            if (diff <= 0) {
                setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
                return;
            }

            setTimeLeft({
                days: Math.floor(diff / (1000 * 60 * 60 * 24)),
                hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
                minutes: Math.floor((diff / 1000 / 60) % 60),
                seconds: Math.floor((diff / 1000) % 60),
            });
        };

        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, [targetDate, timezone]);

    return (
        <div className={`w-full p-4 rounded-3xl backdrop-blur-md shadow-xs ${tokens.card}`}>
            <p className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-2.5 text-center ${tokens.mutedText}`}>
                {label}
            </p>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                <div className={`p-1.5 sm:p-2 rounded-2xl text-center ${tokens.softBox}`}>
                    <span className={`block text-xl sm:text-2xl font-bold ${tokens.titleText}`}>
                        {timeLeft.days}
                    </span>
                    <span className={`block text-[10px] font-medium uppercase ${tokens.mutedText}`}>
                        Días
                    </span>
                </div>
                <div className={`p-1.5 sm:p-2 rounded-2xl text-center ${tokens.softBox}`}>
                    <span className={`block text-xl sm:text-2xl font-bold ${tokens.titleText}`}>
                        {timeLeft.hours}
                    </span>
                    <span className={`block text-[10px] font-medium uppercase ${tokens.mutedText}`}>
                        Horas
                    </span>
                </div>
                <div className={`p-1.5 sm:p-2 rounded-2xl text-center ${tokens.softBox}`}>
                    <span className={`block text-xl sm:text-2xl font-bold ${tokens.titleText}`}>
                        {timeLeft.minutes}
                    </span>
                    <span className={`block text-[10px] font-medium uppercase ${tokens.mutedText}`}>
                        Min
                    </span>
                </div>
                <div className={`p-1.5 sm:p-2 rounded-2xl text-center ${tokens.softBox}`}>
                    <span className={`block text-xl sm:text-2xl font-bold ${tokens.accentText}`}>
                        {timeLeft.seconds}
                    </span>
                    <span className={`block text-[10px] font-medium uppercase ${tokens.accentText}`}>
                        Seg
                    </span>
                </div>
            </div>
        </div>
    );
}

export function BlockRenderer({
    block,
    theme,
    timezone = DEFAULT_TIMEZONE,
    rsvp,
}: BlockRendererProps) {
    const tokens = getThemeTokens(theme);

    switch (block.type) {
        case BlockType.HERO: {
            const c = parseHeroContent(block.content);
            return (
                <section className="relative flex flex-col items-center text-center w-full pt-4">
                    <div className={`mb-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full backdrop-blur-md shadow-xs ${tokens.card}`}>
                        <span className={`inline-block w-1.5 h-1.5 rounded-full ${tokens.accentLine}`} />
                        <span className={`text-[11px] font-bold tracking-[0.22em] uppercase ${tokens.titleText}`}>
                            {c.badge}
                        </span>
                        {c.edition && (
                            <>
                                <span className={`text-xs ${tokens.mutedText}`}>/</span>
                                <span className={`text-[11px] font-semibold tracking-widest ${tokens.accentText}`}>
                                    {c.edition}
                                </span>
                            </>
                        )}
                    </div>

                    <div className="relative w-full max-w-[240px] sm:max-w-[320px] mx-auto flex justify-center items-center">
                        {c.showDecorations && theme.preset === "citla" && (
                            <>
                                <div className="absolute -top-5 -right-5 pointer-events-none z-0 animate-float-slow">
                                    <Image
                                        src="/img/star4.png"
                                        alt="Estrella decorativa"
                                        width={120}
                                        height={120}
                                        className="w-12 sm:w-14 h-auto rotate-12 opacity-90"
                                    />
                                </div>
                                <div className="absolute top-1/4 -left-5 pointer-events-none z-0 animate-float-reverse">
                                    <Image
                                        src="/img/star3.png"
                                        alt="Estrella decorativa"
                                        width={120}
                                        height={120}
                                        className="w-10 sm:w-12 h-auto -rotate-12 opacity-90"
                                    />
                                </div>
                            </>
                        )}

                        {c.heroImageUrl && (
                            <Image
                                src={c.heroImageUrl}
                                alt={c.title}
                                width={420}
                                height={420}
                                className="w-full h-auto object-contain drop-shadow-sm relative z-10 rounded-2xl"
                            />
                        )}

                        {c.overlayImageUrl && (
                            <div className="absolute bottom-0 translate-y-[38%] inset-x-0 flex justify-center pointer-events-none z-20">
                                <Image
                                    src={c.overlayImageUrl}
                                    alt="Decoración texto"
                                    width={720}
                                    height={480}
                                    className="w-[108%] sm:w-[115%] max-w-none h-auto object-contain drop-shadow-xl"
                                />
                            </div>
                        )}
                    </div>

                    <div
                        className={`${
                            c.overlayImageUrl ? "mt-14 sm:mt-16" : "mt-6"
                        } relative z-10 flex flex-col items-center`}
                    >
                        <h1
                            className={`text-4xl sm:text-5xl font-bold tracking-wide leading-tight ${tokens.titleText} ${tokens.displayFontClass}`}
                        >
                            {c.dateLabel || c.title}
                        </h1>
                        {c.timeLabel && (
                            <div className={`mt-2.5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full shadow-xs ${tokens.card}`}>
                                <Clock3 className={`w-3.5 h-3.5 ${tokens.accentText}`} />
                                <span className={`text-xs font-semibold tracking-wider uppercase ${tokens.titleText}`}>
                                    {c.timeLabel}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="mt-5 flex flex-col sm:flex-row items-center gap-2.5 w-full">
                        <div className={`w-full sm:w-1/2 py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs ${tokens.secondaryBtn}`}>
                            <MapPin className={`w-3.5 h-3.5 ${tokens.accentText}`} />
                            <span>{c.secondaryCtaLabel}</span>
                        </div>
                        <div className={`w-full sm:w-1/2 py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow-md ${tokens.primaryBtn}`}>
                            <Link2 className="w-3.5 h-3.5" />
                            <span>{c.primaryCtaLabel}</span>
                        </div>
                    </div>

                    {c.subtitle && (
                        <div className="mt-6 flex flex-col items-center gap-1 opacity-70">
                            <span className={`text-[11px] font-medium tracking-wider ${tokens.mutedText}`}>
                                {c.subtitle}
                            </span>
                            <ChevronDown className={`w-4 h-4 ${tokens.mutedText}`} />
                        </div>
                    )}
                </section>
            );
        }

        case BlockType.COUNTDOWN: {
            const c = parseCountdownContent(block.content);
            return (
                <CountdownWidget
                    targetDate={c.targetDate}
                    label={c.label}
                    timezone={timezone}
                    tokens={tokens}
                />
            );
        }

        case BlockType.ITINERARY: {
            const c = parseItineraryContent(block.content);
            return (
                <section className="w-full text-left">
                    <div className="flex items-center gap-2 mb-1.5">
                        <span className={`w-6 h-0.5 rounded-full ${tokens.accentLine}`} />
                        <span className={`text-[10px] font-bold uppercase tracking-[0.25em] ${tokens.mutedText}`}>
                            {c.eyebrow}
                        </span>
                    </div>
                    <h2
                        className={`text-2xl sm:text-3xl font-bold mb-5 ${tokens.titleText} ${tokens.displayFontClass}`}
                    >
                        {c.title}
                    </h2>

                    <div className={`relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 ${tokens.timelineLine}`}>
                        {c.items.map((item, idx) => (
                            <div key={`${item.title}-${idx}`} className="relative">
                                <div
                                    className={`absolute -left-[25px] top-2 w-5 h-5 rounded-full border-2 flex items-center justify-center shadow-xs ${
                                        item.highlight ? tokens.dotHighlight : tokens.dotDefault
                                    }`}
                                >
                                    <div className={`w-2 h-2 rounded-full ${tokens.accentLine}`} />
                                </div>

                                <div
                                    className={
                                        item.highlight
                                            ? `p-4 rounded-2xl shadow-md ${tokens.highlightCard}`
                                            : `p-4 rounded-2xl shadow-xs ${tokens.card}`
                                    }
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <span
                                                className={`text-[11px] font-bold font-mono tracking-wider ${
                                                    item.highlight ? "opacity-85" : tokens.accentText
                                                }`}
                                            >
                                                {item.time}
                                            </span>
                                            <h3 className="text-sm font-bold mt-0.5 flex flex-wrap items-center gap-2">
                                                <span>{item.title}</span>
                                                {item.badge && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/15 border border-white/25">
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </h3>
                                            {item.description && (
                                                <p className="text-xs mt-1 leading-relaxed opacity-85">
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>
                                        <div
                                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${tokens.iconBox}`}
                                        >
                                            <ItineraryIcon iconType={item.iconType} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        case BlockType.DRESS_CODE: {
            const c = parseDressCodeContent(block.content);
            return (
                <section className="w-full text-left">
                    <div className={`p-5 rounded-3xl shadow-sm ${tokens.card}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div>
                                <span className={`text-[10px] font-bold uppercase tracking-[0.25em] ${tokens.mutedText}`}>
                                    {c.eyebrow}
                                </span>
                                <h3 className={`text-lg font-bold mt-0.5 ${tokens.titleText}`}>
                                    {c.title}
                                </h3>
                            </div>
                            {c.badge && (
                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${tokens.badgeBg}`}>
                                    {c.badge}
                                </span>
                            )}
                        </div>

                        <div className={`p-3.5 rounded-2xl flex items-center gap-3 my-2 ${tokens.softBox}`}>
                            <div className="w-10 h-10 rounded-xl bg-white text-neutral-900 flex items-center justify-center shrink-0 border border-stone-200 text-lg">
                                {c.emoji}
                            </div>
                            <div>
                                <p className={`text-sm font-bold ${tokens.titleText}`}>{c.headline}</p>
                                <p className={`text-xs mt-0.5 ${tokens.bodyText}`}>{c.description}</p>
                            </div>
                        </div>

                        {c.quote && (
                            <p className={`text-xs mt-3 leading-relaxed italic p-3 rounded-xl ${tokens.softBox} ${tokens.bodyText}`}>
                                &ldquo;{c.quote}&rdquo;
                            </p>
                        )}
                    </div>
                </section>
            );
        }

        case BlockType.TEXT: {
            const c = parseTextContent(block.content);
            return (
                <section className="w-full text-left">
                    <div className={`p-4 rounded-2xl shadow-xs ${tokens.card}`}>
                        <div className="flex items-start gap-3.5">
                            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tokens.iconBox}`}>
                                <Martini className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0 pt-0.5">
                                <span className={`text-[11px] font-bold uppercase tracking-wider ${tokens.mutedText}`}>
                                    {c.eyebrow}
                                </span>
                                <p className={`text-sm font-bold mt-0.5 ${tokens.titleText}`}>
                                    {c.title}
                                </p>
                                {c.description && (
                                    <p className={`text-xs mt-0.5 ${tokens.bodyText}`}>
                                        {c.description}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            );
        }

        case BlockType.GALLERY: {
            const c = parseGalleryContent(block.content);
            return (
                <section className="w-full text-center">
                    <div className="flex items-center justify-center gap-2 mb-1.5">
                        <span className={`w-6 h-0.5 rounded-full ${tokens.accentLine}`} />
                        <span className={`text-[10px] font-bold uppercase tracking-[0.25em] ${tokens.mutedText}`}>
                            {c.eyebrow}
                        </span>
                        <span className={`w-6 h-0.5 rounded-full ${tokens.accentLine}`} />
                    </div>
                    <h2
                        className={`text-3xl sm:text-4xl font-bold mb-6 ${tokens.titleText} ${tokens.displayFontClass}`}
                    >
                        {c.title}
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 px-2">
                        {c.items.map((item, idx) => (
                            <div
                                key={`${item.imageUrl}-${idx}`}
                                className={`bg-white p-3 pb-4 rounded-2xl shadow-md border border-neutral-200/80 ${
                                    idx % 2 === 0 ? "-rotate-1" : "rotate-1"
                                }`}
                            >
                                <div className="h-3.5 w-20 bg-pink-200/80 border-y border-pink-300/60 mx-auto -mt-5 mb-2" />
                                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-neutral-100">
                                    <Image
                                        src={item.imageUrl || "/placeholder.jpg"}
                                        alt={item.caption || "Foto"}
                                        width={400}
                                        height={400}
                                        className="object-cover w-full h-full"
                                    />
                                </div>
                                {item.caption && (
                                    <p className="mt-2.5 font-serif italic text-xs text-neutral-700">
                                        {item.caption}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        case BlockType.GIFTS: {
            const c = parseGiftsContent(block.content);
            return (
                <section className="w-full text-left">
                    <div className={`p-5 rounded-3xl shadow-sm ${tokens.giftBox}`}>
                        <div className="flex items-start gap-3.5">
                            <span className="text-3xl shrink-0">{c.emoji}</span>
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-[0.25em] opacity-75">
                                    {c.eyebrow}
                                </span>
                                <p className={`text-sm font-bold mt-0.5 ${tokens.giftTitle}`}>
                                    {c.title}
                                </p>
                                {c.description && (
                                    <p className={`text-xs mt-1 leading-relaxed ${tokens.giftText}`}>
                                        {c.description}
                                    </p>
                                )}
                                {c.bankClabe && (
                                    <p className={`text-[11px] font-mono font-semibold mt-2 ${tokens.giftTitle}`}>
                                        CLABE: {c.bankClabe}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            );
        }

        case BlockType.LOCATION: {
            const c = parseLocationContent(block.content);
            return (
                <section className="w-full text-left">
                    <div className={`p-5 rounded-3xl shadow-sm ${tokens.card}`}>
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <span className={`text-[10px] font-bold uppercase tracking-[0.25em] ${tokens.mutedText}`}>
                                    {c.eyebrow}
                                </span>
                                <h3 className={`text-lg font-bold mt-0.5 ${tokens.titleText}`}>
                                    {c.title}
                                </h3>
                            </div>
                            <MapPin className={`w-5 h-5 ${tokens.accentText}`} />
                        </div>

                        <div className={`p-3 rounded-2xl mb-3 ${tokens.softBox}`}>
                            <p className={`text-[10px] font-semibold uppercase ${tokens.mutedText}`}>
                                Dirección
                            </p>
                            <p className={`text-xs font-bold leading-snug mt-0.5 ${tokens.titleText}`}>
                                {c.address}
                            </p>
                        </div>

                        <div className="relative w-full h-32 rounded-2xl bg-[#e8ede9] border border-stone-300 overflow-hidden p-4 flex flex-col items-center justify-center">
                            <div className="px-3 py-1 bg-neutral-900 text-amber-50 text-[10px] font-bold rounded-full shadow-md mb-1">
                                {c.mapLabel}
                            </div>
                            <MapPin className="w-6 h-6 text-pink-600 fill-pink-100" />
                        </div>

                        {c.note && (
                            <div className={`mt-3 p-3 rounded-xl text-xs ${tokens.softBox} ${tokens.bodyText}`}>
                                💡 {c.note}
                            </div>
                        )}

                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <a
                                href={c.mapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className={`py-2 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 ${tokens.primaryBtn}`}
                            >
                                <span>Google Maps</span>
                                <ExternalLink className="w-3 h-3 opacity-70" />
                            </a>
                            <a
                                href={c.wazeUrl}
                                target="_blank"
                                rel="noreferrer"
                                className={`py-2 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 ${tokens.secondaryBtn}`}
                            >
                                <span>Abrir en Waze</span>
                                <ExternalLink className="w-3 h-3 opacity-70" />
                            </a>
                        </div>
                    </div>
                </section>
            );
        }

        case BlockType.ATTENDANCE: {
            const c = parseAttendanceContent(block.content);
            return (
                <section className="w-full text-center">
                    <div className={`p-7 rounded-3xl shadow-xl ${tokens.ctaBox}`}>
                        {c.emoji && <span className="text-2xl mb-2 inline-block">{c.emoji}</span>}
                        <h2
                            className={`text-3xl sm:text-4xl font-bold tracking-wide ${tokens.displayFontClass}`}
                        >
                            {c.title}
                        </h2>
                        {c.eventSummary && (
                            <p className="text-xs opacity-80 mt-2">{c.eventSummary}</p>
                        )}
                        {rsvp ? (
                            <RsvpForm rsvp={rsvp} timezone={timezone} buttonClass={tokens.ctaButton} />
                        ) : (
                            <div className={`mt-5 w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 ${tokens.ctaButton}`}>
                                <Link2 className="w-4 h-4" />
                                <span>{c.ctaLabel}</span>
                            </div>
                        )}
                    </div>
                </section>
            );
        }

        case BlockType.FOOTER: {
            const c = parseFooterContent(block.content);
            return (
                <footer className={`py-4 text-center text-xs font-medium ${tokens.mutedText}`}>
                    {c.text}
                </footer>
            );
        }

        default:
            return null;
    }
}

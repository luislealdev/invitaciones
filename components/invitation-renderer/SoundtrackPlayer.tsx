"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

interface SoundtrackPlayerProps {
    src: string;
}

export function SoundtrackPlayer({ src }: SoundtrackPlayerProps) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [hasError, setHasError] = useState(false);

    // Los navegadores bloquean el audio automático: la música arranca con el primer toque del invitado.
    useEffect(() => {
        const startOnFirstInteraction = (event: Event) => {
            if (event.target instanceof Node && buttonRef.current?.contains(event.target)) return;
            audioRef.current?.play().catch(() => undefined);
            removeListeners();
        };
        const removeListeners = () => {
            document.removeEventListener("click", startOnFirstInteraction);
            document.removeEventListener("keydown", startOnFirstInteraction);
        };

        document.addEventListener("click", startOnFirstInteraction);
        document.addEventListener("keydown", startOnFirstInteraction);
        return removeListeners;
    }, []);

    const togglePlayback = () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) {
            audio.play().catch(() => setHasError(true));
        } else {
            audio.pause();
        }
    };

    return (
        <>
            <audio
                ref={audioRef}
                src={src}
                loop
                preload="none"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onError={() => setHasError(true)}
            />
            {!hasError && (
                <button
                    ref={buttonRef}
                    type="button"
                    onClick={togglePlayback}
                    aria-pressed={isPlaying}
                    aria-label={isPlaying ? "Pausar música" : "Reproducir música"}
                    title={isPlaying ? "Pausar música" : "Reproducir música"}
                    className="fixed top-4 right-4 z-50 inline-flex size-12 items-center justify-center rounded-full border border-neutral-200 bg-white/90 text-neutral-900 shadow-lg backdrop-blur transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 cursor-pointer"
                >
                    {isPlaying ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
                </button>
            )}
        </>
    );
}

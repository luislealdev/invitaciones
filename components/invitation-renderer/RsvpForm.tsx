"use client";

import { useState } from "react";
import { AttendanceStatus } from "@prisma/client";
import { toast } from "sonner";
import { Check, Loader2, X } from "lucide-react";

import { respondAttendance } from "@/actions/attendance";
import { IRsvpGuest } from "@/interfaces";
import { formatDate } from "@/utils/format-date";

interface RsvpFormProps {
    rsvp: IRsvpGuest;
    timezone: string;
    buttonClass: string;
}

// Confirmación de asistencia del invitado desde su enlace personal.
export function RsvpForm({ rsvp, timezone, buttonClass }: RsvpFormProps) {
    const [status, setStatus] = useState(rsvp.status);
    const [count, setCount] = useState(Math.max(rsvp.attendeeCount, 1));
    const [isEditing, setIsEditing] = useState(rsvp.status === AttendanceStatus.PENDING);
    const [isSaving, setIsSaving] = useState(false);

    const isClosed = Boolean(rsvp.attendanceDeadline && new Date(rsvp.attendanceDeadline) < new Date());

    const submit = async (nextStatus: typeof AttendanceStatus.CONFIRMED | typeof AttendanceStatus.DECLINED) => {
        setIsSaving(true);
        try {
            const result = await respondAttendance({
                token: rsvp.token,
                status: nextStatus,
                attendeeCount: nextStatus === AttendanceStatus.CONFIRMED ? count : 0,
            });
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success(result.message);
            setStatus(nextStatus);
            setIsEditing(false);
        } catch {
            toast.error("No se pudo guardar tu respuesta, intenta de nuevo");
        } finally {
            setIsSaving(false);
        }
    };

    if (!isEditing || isClosed) {
        return (
            <div className="mt-5 space-y-2 text-sm">
                <p className="font-semibold">
                    {status === AttendanceStatus.CONFIRMED
                        ? `¡Confirmaste ${count} ${count === 1 ? "lugar" : "lugares"}! 🎉`
                        : status === AttendanceStatus.DECLINED
                          ? "Nos avisaste que no podrás asistir 💌"
                          : "La confirmación ya cerró"}
                </p>
                {!isClosed && (
                    <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="text-xs underline underline-offset-2 opacity-80 hover:opacity-100 cursor-pointer"
                    >
                        Cambiar mi respuesta
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="mt-5 space-y-3 text-sm">
            <p>
                Hola <strong>{rsvp.guestName}</strong>, ¿nos acompañas?
                {rsvp.attendanceDeadline && ` Confirma antes del ${formatDate(rsvp.attendanceDeadline, timezone)}.`}
            </p>

            {rsvp.maxAttendees > 1 && (
                <label className="flex items-center justify-center gap-2 text-xs">
                    <span>¿Cuántos asistirán?</span>
                    <select
                        value={count}
                        onChange={(e) => setCount(Number(e.target.value))}
                        className="rounded-lg bg-white/90 px-2 py-1 text-sm text-neutral-900"
                    >
                        {Array.from({ length: rsvp.maxAttendees }, (_, index) => index + 1).map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </label>
            )}

            <div className="grid grid-cols-2 gap-2">
                <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => submit(AttendanceStatus.CONFIRMED)}
                    className={`flex items-center justify-center gap-1.5 rounded-2xl py-3 font-bold disabled:opacity-60 cursor-pointer ${buttonClass}`}
                >
                    {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                    Sí asistiré
                </button>
                <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => submit(AttendanceStatus.DECLINED)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-current/40 py-3 font-semibold disabled:opacity-60 cursor-pointer"
                >
                    <X className="size-4" />
                    No podré ir
                </button>
            </div>
        </div>
    );
}

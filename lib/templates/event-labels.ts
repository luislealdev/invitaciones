import { AttendanceStatus, EventType, InvitationStatus } from "@prisma/client";

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
    PENDING: "Pendiente",
    CONFIRMED: "Confirmado",
    DECLINED: "No asiste",
};

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
    WEDDING: "Boda",
    BIRTHDAY: "Cumpleaños",
    QUINCEANERA: "XV Años",
    GRADUATION: "Graduación",
    BAPTISM: "Bautizo",
    BABY_SHOWER: "Baby Shower",
    CORPORATE: "Corporativo",
    OTHER: "Otro",
};

export const EVENT_TYPE_OPTIONS: { value: EventType; label: string }[] = [
    { value: EventType.BIRTHDAY, label: EVENT_TYPE_LABELS.BIRTHDAY },
    { value: EventType.WEDDING, label: EVENT_TYPE_LABELS.WEDDING },
    { value: EventType.QUINCEANERA, label: EVENT_TYPE_LABELS.QUINCEANERA },
    { value: EventType.GRADUATION, label: EVENT_TYPE_LABELS.GRADUATION },
    { value: EventType.BAPTISM, label: EVENT_TYPE_LABELS.BAPTISM },
    { value: EventType.BABY_SHOWER, label: EVENT_TYPE_LABELS.BABY_SHOWER },
    { value: EventType.CORPORATE, label: EVENT_TYPE_LABELS.CORPORATE },
    { value: EventType.OTHER, label: EVENT_TYPE_LABELS.OTHER },
];

export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
    DRAFT: "Borrador",
    PUBLISHED: "Publicada",
    ARCHIVED: "Archivada",
};

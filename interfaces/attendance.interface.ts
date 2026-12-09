import { Attendance, InvitationDelivery, User } from "@prisma/client";

export interface IAttendanceExtended extends Attendance {
    guest: Pick<User, "id" | "name" | "email" | "phone">;
    // Solo el envío más reciente.
    deliveries: InvitationDelivery[];
}

// Datos del invitado que ve su invitación desde su enlace personal (RSVP).
export interface IRsvpGuest
    extends Pick<Attendance, "token" | "status" | "maxAttendees" | "attendeeCount" | "attendanceDeadline"> {
    guestName: string;
}

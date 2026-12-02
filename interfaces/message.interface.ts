import { Attendance, Invitation, Message, User } from "@prisma/client";

export interface IMessageExtended extends Message {
    invitation?: Pick<Invitation, "id" | "name" | "slug" | "userId"> | null;
    guest?: Pick<User, "id" | "name" | "email" | "phone"> | null;
    attendance?: Attendance | null;
}

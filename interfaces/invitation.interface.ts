import { Invitation, InvitationBlock, Template, User } from "@prisma/client";

// Lo necesario para enviar la invitación a los invitados (enlace, fecha y textos).
export interface ISendableInvitation
    extends Pick<
        Invitation,
        "id" | "name" | "slug" | "status" | "eventDate" | "timezone" | "whatsappMessage" | "emailSubject" | "emailMessage"
    > {}

export interface IInvitationExtended extends Invitation {
    blocks: InvitationBlock[];
    template?: Template;
    user?: Pick<User, "id" | "name" | "email" | "phone" | "role">;
    _count?: {
        messages: number;
        attendances: number;
    };
}

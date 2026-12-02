import { Invitation, InvitationBlock, Template, User } from "@prisma/client";

export interface IInvitationExtended extends Invitation {
    blocks: InvitationBlock[];
    template?: Template;
    user?: Pick<User, "id" | "name" | "email" | "phone" | "role">;
    _count?: {
        messages: number;
        attendances: number;
    };
}

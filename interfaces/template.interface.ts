import { Template, TemplateBlock } from "@prisma/client";

export interface ITemplateExtended extends Template {
    blocks: TemplateBlock[];
    _count?: {
        invitations: number;
        savedBy: number;
    };
}

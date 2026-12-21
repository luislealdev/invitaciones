import { notFound, redirect } from "next/navigation";
import { Role } from "@prisma/client";

import { auth } from "@/auth.config";
import { getTemplateById } from "@/actions/template";
import { parseTheme } from "@/components/invitation-renderer/block-parsers";
import { CanvaEditor } from "@/components/editor/CanvaEditor";
import { jsonValueToInputObject } from "@/components/editor/editor-types";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";

export const dynamic = "force-dynamic";

export default async function EditTemplatePage(props: {
    params: Promise<{ id: string }>;
}) {
    const session = await auth();
    if (!session?.user) {
        redirect("/auth");
    }

    if (session.user.role !== Role.ADMIN) {
        redirect("/templates");
    }

    const { id } = await props.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
        notFound();
    }

    const result = await getTemplateById(numericId);

    if (!result.ok || !result.data) {
        notFound();
    }

    const template = result.data;

    return (
        <div className="min-h-screen lg:h-dvh lg:overflow-hidden bg-background text-foreground flex flex-col">
            <WorkspaceHeader
                userName={session.user.name || session.user.email || "Usuario"}
                userRole={session.user.role}
            />
            <CanvaEditor
                initialData={{
                    mode: "template",
                    id: template.id,
                    name: template.name,
                    slug: template.slug,
                    eventType: template.eventType,
                    theme: parseTheme(template.theme),
                    description: template.description ?? "",
                    previewUrl: template.previewUrl ?? "",
                    isActive: template.isActive,
                    blocks: template.blocks.map((block) => ({
                        clientKey: `db-${block.id}`,
                        id: block.id,
                        type: block.type,
                        variant: block.variant,
                        position: block.position,
                        content: jsonValueToInputObject(block.content),
                        styles: jsonValueToInputObject(block.styles),
                        isVisible: block.isVisible,
                    })),
                }}
            />
        </div>
    );
}

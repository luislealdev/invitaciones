import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth.config";
import { getInvitationById } from "@/actions/invitation";
import { formatDateTimeLocalInTimeZone } from "@/utils/format-date";
import { parseTheme } from "@/components/invitation-renderer/block-parsers";
import { CanvaEditor } from "@/components/editor/CanvaEditor";
import { jsonValueToInputObject } from "@/components/editor/editor-types";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";

export const dynamic = "force-dynamic";

export default async function InvitationEditorPage(props: {
    params: Promise<{ id: string }>;
}) {
    const session = await auth();
    if (!session?.user) {
        redirect("/auth");
    }

    const { id } = await props.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
        notFound();
    }

    const result = await getInvitationById(numericId);

    if (!result.ok || !result.data) {
        notFound();
    }

    const invitation = result.data;

    return (
        <div className="min-h-screen lg:h-dvh lg:overflow-hidden bg-background text-foreground flex flex-col">
            <WorkspaceHeader
                userName={session.user.name || session.user.email || "Usuario"}
                userRole={session.user.role}
            />
            <CanvaEditor
                initialData={{
                    mode: "invitation",
                    id: invitation.id,
                    name: invitation.name,
                    slug: invitation.slug,
                    eventType: invitation.eventType,
                    theme: parseTheme(invitation.theme),
                    templateId: invitation.templateId,
                    templateName: invitation.template.name,
                    eventDate: formatDateTimeLocalInTimeZone(
                        invitation.eventDate,
                        invitation.timezone
                    ),
                    timezone: invitation.timezone,
                    soundtrack: invitation.soundtrack ?? "",
                    status: invitation.status,
                    blocks: invitation.blocks.map((block) => ({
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

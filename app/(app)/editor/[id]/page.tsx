import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth.config";
import { getInvitationById } from "@/actions/invitation";
import { formatDateTimeLocalInTimeZone } from "@/utils/format-date";
import { parseTheme } from "@/components/invitation-renderer/block-parsers";
import { CanvaEditor } from "@/components/editor/CanvaEditor";
import { jsonValueToInputObject } from "@/components/editor/editor-types";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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
    const result = await getInvitationById(numericId);

    if (!result.ok || !result.data) {
        return (
            <div className="min-h-screen bg-background text-foreground">
                <WorkspaceHeader
                    userName={session.user.name || session.user.email || "Usuario"}
                    userRole={session.user.role}
                />
                <div className="mx-auto max-w-2xl px-4 py-12">
                    <Card className="border-dashed text-center py-10">
                        <CardContent className="space-y-4">
                            <h1 className="text-xl font-bold">Invitación no disponible</h1>
                            <p className="text-sm text-muted-foreground">
                                {result.message || "No fue posible cargar la invitación solicitada."}
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Button render={<Link href="/invitations" />} variant="outline">
                                    Mis Invitaciones
                                </Button>
                                <Button render={<Link href="/templates" />}>
                                    Ver Plantillas
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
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

import Link from "next/link";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";

import { auth } from "@/auth.config";
import { getTemplateById } from "@/actions/template";
import { parseTheme } from "@/components/invitation-renderer/block-parsers";
import { CanvaEditor } from "@/components/editor/CanvaEditor";
import { jsonValueToInputObject } from "@/components/editor/editor-types";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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
    const result = await getTemplateById(numericId);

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
                            <h1 className="text-xl font-bold">Plantilla no disponible</h1>
                            <p className="text-sm text-muted-foreground">
                                {result.message || "No fue posible cargar la plantilla solicitada."}
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Button render={<Link href="/templates" />}>
                                    Volver al Catálogo
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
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

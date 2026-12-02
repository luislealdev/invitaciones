import { redirect } from "next/navigation";
import { BlockType, EventType, Role } from "@prisma/client";

import { auth } from "@/auth.config";
import {
    THEME_PRESETS,
    createDefaultBlockContent,
} from "@/lib/templates/block-defaults";
import { CanvaEditor } from "@/components/editor/CanvaEditor";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";

export const dynamic = "force-dynamic";

export default async function NewTemplatePage() {
    const session = await auth();
    if (!session?.user) {
        redirect("/auth");
    }

    if (session.user.role !== Role.ADMIN) {
        redirect("/templates");
    }

    const invittaTheme =
        THEME_PRESETS.find((preset) => preset.key === "invitta")?.theme ??
        THEME_PRESETS[0].theme;

    return (
        <div className="min-h-screen lg:h-dvh lg:overflow-hidden bg-background text-foreground flex flex-col">
            <WorkspaceHeader
                userName={session.user.name || session.user.email || "Usuario"}
                userRole={session.user.role}
            />
            <CanvaEditor
                initialData={{
                    mode: "template",
                    name: "Nueva Plantilla",
                    slug: "nueva-plantilla",
                    eventType: EventType.BIRTHDAY,
                    theme: invittaTheme,
                    description: "Plantilla personalizable lista para tus invitados.",
                    previewUrl: "/img/citla.PNG",
                    isActive: true,
                    blocks: [
                        {
                            clientKey: "new-hero",
                            type: BlockType.HERO,
                            variant: "default",
                            position: 0,
                            content: createDefaultBlockContent(BlockType.HERO),
                            styles: {},
                            isVisible: true,
                        },
                        {
                            clientKey: "new-location",
                            type: BlockType.LOCATION,
                            variant: "default",
                            position: 1,
                            content: createDefaultBlockContent(BlockType.LOCATION),
                            styles: {},
                            isVisible: true,
                        },
                        {
                            clientKey: "new-footer",
                            type: BlockType.FOOTER,
                            variant: "default",
                            position: 2,
                            content: createDefaultBlockContent(BlockType.FOOTER),
                            styles: {},
                            isVisible: true,
                        },
                    ],
                }}
            />
        </div>
    );
}

import { redirect } from "next/navigation";
import { EventType } from "@prisma/client";

import { auth } from "@/auth.config";
import { getPaginatedTemplates } from "@/actions/template";
import { ISearchParams, ITemplateExtended } from "@/interfaces";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";
import { TemplatesCatalog } from "./ui/TemplatesCatalog";
import { BrandPulseLoader, EditorPageSkeleton } from "@/components/saas/Loaders";

export const dynamic = "force-dynamic";

const isValidEventType = (value: string | undefined): value is EventType => {
    if (!value) return false;
    return Object.values(EventType).includes(value as EventType);
};

export default async function TemplatesPage(props: {
    searchParams: Promise<ISearchParams>;
}) {
    const session = await auth();
    if (!session?.user) {
        redirect("/auth");
    }

    const searchParams = await props.searchParams;
    const parsedPage = searchParams.page ? parseInt(searchParams.page, 10) : 1;
    const parsedTake = searchParams.take ? parseInt(searchParams.take, 10) : 12;

    const page = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
    const take = Number.isNaN(parsedTake) || parsedTake < 1 ? 12 : parsedTake;
    const search = searchParams.search || "";
    const rawEventType = searchParams.eventType;
    const eventTypeFilter = isValidEventType(rawEventType) ? rawEventType : undefined;

    const { data, total, totalPages } = await getPaginatedTemplates({
        page,
        take,
        search,
        eventType: eventTypeFilter,
    });

    return (
        <div className="min-h-screen bg-background text-foreground">
            <WorkspaceHeader
                userName={session.user.name || session.user.email || "Usuario"}
                userRole={session.user.role}
            />
            <TemplatesCatalog
                data={(data as ITemplateExtended[]) || []}
                total={total || 0}
                totalPages={totalPages || 1}
                page={page}
                take={take}
                search={search}
                eventType={eventTypeFilter || "ALL"}
                userRole={session.user.role}
            />
        </div>
    );
}

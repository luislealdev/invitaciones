import { redirect } from "next/navigation";
import { InvitationStatus } from "@prisma/client";

import { auth } from "@/auth.config";
import { getPaginatedInvitations } from "@/actions/invitation";
import { IInvitationExtended, ISearchParams } from "@/interfaces";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";
import { InvitationsList } from "./ui/InvitationsList";

export const dynamic = "force-dynamic";

const isValidInvitationStatus = (
    value: string | undefined
): value is InvitationStatus => {
    if (!value) return false;
    return Object.values(InvitationStatus).includes(value as InvitationStatus);
};

export default async function InvitationsPage(props: {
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
    const statusFilter = isValidInvitationStatus(searchParams.status)
        ? searchParams.status
        : undefined;

    const sessionUserId = Number(session.user.id);

    const { data, total, totalPages } = await getPaginatedInvitations({
        page,
        take,
        search,
        status: statusFilter,
        userId: Number.isInteger(sessionUserId) && sessionUserId > 0 ? sessionUserId : undefined,
    });

    return (
        <div className="min-h-screen bg-background text-foreground">
            <WorkspaceHeader
                userName={session.user.name || session.user.email || "Usuario"}
                userRole={session.user.role}
            />
            <InvitationsList
                data={(data as IInvitationExtended[]) || []}
                total={total || 0}
                totalPages={totalPages || 1}
                page={page}
                take={take}
                search={search}
                status={statusFilter || "ALL"}
            />
        </div>
    );
}

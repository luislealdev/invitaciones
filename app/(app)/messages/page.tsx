import { redirect } from "next/navigation";
import { Role } from "@prisma/client";

import { auth } from "@/auth.config";
import { getPaginatedInvitations } from "@/actions/invitation";
import { getUnassignedMessagesCount } from "@/actions/message";
import { IInvitationExtended, ISearchParams } from "@/interfaces";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";
import { MailboxesHub } from "./ui/MailboxesHub";

export const dynamic = "force-dynamic";

export default async function MessagesHubPage(props: {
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

    const sessionUserId = Number(session.user.id);
    const isAdmin = session.user.role === Role.ADMIN;

    const [invitationsResult, unassignedResult] = await Promise.all([
        getPaginatedInvitations({
            page,
            take,
            search,
            userId: Number.isInteger(sessionUserId) && sessionUserId > 0 ? sessionUserId : undefined,
        }),
        isAdmin ? getUnassignedMessagesCount() : Promise.resolve({ ok: true, count: 0 }),
    ]);

    return (
        <div className="min-h-screen bg-background text-foreground">
            <WorkspaceHeader
                userName={session.user.name || session.user.email || "Usuario"}
                userRole={session.user.role}
            />
            <MailboxesHub
                data={(invitationsResult.data as IInvitationExtended[]) || []}
                total={invitationsResult.total || 0}
                totalPages={invitationsResult.totalPages || 1}
                page={page}
                take={take}
                search={search}
                isAdmin={isAdmin}
                unassignedCount={unassignedResult.count || 0}
            />
        </div>
    );
}

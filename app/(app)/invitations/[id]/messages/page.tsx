import Link from "next/link";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";

import { auth } from "@/auth.config";
import { getInvitationById } from "@/actions/invitation";
import {
    getPaginatedMessages,
    getUnassignedMessagesCount,
} from "@/actions/message";
import {
    IInvitationExtended,
    IMessageExtended,
    ISearchParams,
} from "@/interfaces";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InvitationMessagesClient } from "./ui/InvitationMessagesClient";

export const dynamic = "force-dynamic";

export default async function InvitationMessagesPage(props: {
    params: Promise<{ id: string }>;
    searchParams: Promise<ISearchParams>;
}) {
    const session = await auth();
    if (!session?.user) {
        redirect("/auth");
    }

    const { id } = await props.params;
    const searchParams = await props.searchParams;
    const numericId = Number(id);

    const parsedPage = searchParams.page ? parseInt(searchParams.page, 10) : 1;
    const parsedTake = searchParams.take ? parseInt(searchParams.take, 10) : 24;

    const page = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
    const take = Number.isNaN(parsedTake) || parsedTake < 1 ? 24 : parsedTake;
    const search = searchParams.search || "";
    const isAdmin = session.user.role === Role.ADMIN;

    const [invitationResult, messagesResult, unassignedResult] = await Promise.all([
        getInvitationById(numericId),
        getPaginatedMessages({
            page,
            take,
            search,
            invitationId: numericId,
        }),
        isAdmin ? getUnassignedMessagesCount() : Promise.resolve({ ok: true, count: 0 }),
    ]);

    if (!invitationResult.ok || !invitationResult.data) {
        return (
            <div className="min-h-screen bg-background text-foreground">
                <WorkspaceHeader
                    userName={session.user.name || session.user.email || "Usuario"}
                    userRole={session.user.role}
                />
                <div className="mx-auto max-w-2xl px-4 py-12">
                    <Card className="border-dashed text-center py-10">
                        <CardContent className="space-y-4">
                            <h1 className="text-xl font-bold">Buzón no disponible</h1>
                            <p className="text-sm text-muted-foreground">
                                {invitationResult.message ||
                                    "No tienes permisos para ver el buzón de esta invitación."}
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Button render={<Link href="/messages" />} variant="outline">
                                    Mis Buzones
                                </Button>
                                <Button render={<Link href="/invitations" />}>
                                    Mis Invitaciones
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <WorkspaceHeader
                userName={session.user.name || session.user.email || "Usuario"}
                userRole={session.user.role}
            />
            <InvitationMessagesClient
                invitation={invitationResult.data as IInvitationExtended}
                data={(messagesResult.data as IMessageExtended[]) || []}
                total={messagesResult.total || 0}
                totalPages={messagesResult.totalPages || 1}
                page={page}
                take={take}
                search={search}
                isAdmin={isAdmin}
                unassignedCount={unassignedResult.count || 0}
            />
        </div>
    );
}

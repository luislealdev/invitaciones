import Link from "next/link";
import { redirect } from "next/navigation";
import { AttendanceStatus, WhatsAppSessionStatus } from "@prisma/client";
import { z } from "zod";

import { auth } from "@/auth.config";
import { getPaginatedAttendances } from "@/actions/attendance";
import { getInvitationById } from "@/actions/invitation";
import { getWhatsAppStatus } from "@/actions/whatsapp";
import { ISearchParams } from "@/interfaces";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InvitationGuestsClient } from "./ui/InvitationGuestsClient";

export const dynamic = "force-dynamic";

export default async function InvitationGuestsPage(props: {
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
    const parsedTake = searchParams.take ? parseInt(searchParams.take, 10) : 20;
    const page = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
    const take = Number.isNaN(parsedTake) || parsedTake < 1 ? 20 : parsedTake;
    const search = searchParams.search || "";
    const parsedStatus = z.nativeEnum(AttendanceStatus).safeParse(searchParams.status);
    const attendanceStatus = parsedStatus.success ? parsedStatus.data : undefined;

    const [invitationResult, attendancesResult, whatsappResult] = await Promise.all([
        getInvitationById(numericId),
        getPaginatedAttendances({ page, take, search, invitationId: numericId, attendanceStatus }),
        getWhatsAppStatus(),
    ]);

    const header = (
        <WorkspaceHeader
            userName={session.user.name || session.user.email || "Usuario"}
            userRole={session.user.role}
        />
    );

    if (!invitationResult.ok || !invitationResult.data) {
        return (
            <div className="min-h-screen bg-background text-foreground">
                {header}
                <div className="mx-auto max-w-2xl px-4 py-12">
                    <Card className="border-dashed text-center py-10">
                        <CardContent className="space-y-4">
                            <h1 className="text-xl font-bold">Invitados no disponibles</h1>
                            <p className="text-sm text-muted-foreground">
                                {invitationResult.message ||
                                    "No tienes permisos para ver los invitados de esta invitación."}
                            </p>
                            <Button render={<Link href="/invitations" />}>Mis Invitaciones</Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    const invitation = invitationResult.data;

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            {header}
            <InvitationGuestsClient
                invitation={{
                    id: invitation.id,
                    name: invitation.name,
                    slug: invitation.slug,
                    status: invitation.status,
                    eventDate: invitation.eventDate,
                    timezone: invitation.timezone,
                    whatsappMessage: invitation.whatsappMessage,
                    emailSubject: invitation.emailSubject,
                    emailMessage: invitation.emailMessage,
                }}
                whatsappConnected={whatsappResult.data?.status === WhatsAppSessionStatus.WORKING}
                data={attendancesResult.data}
                total={attendancesResult.total}
                totalPages={attendancesResult.totalPages || 1}
                page={page}
                take={take}
                search={search}
                status={attendanceStatus ?? "ALL"}
            />
        </div>
    );
}

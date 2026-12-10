import { redirect } from "next/navigation";

import { auth } from "@/auth.config";
import { getWhatsAppStatus } from "@/actions/whatsapp";
import { WorkspaceHeader } from "@/components/saas/WorkspaceHeader";
import { WhatsAppConnectClient } from "./ui/WhatsAppConnectClient";

export const dynamic = "force-dynamic";

export default async function WhatsAppPage() {
    const session = await auth();
    if (!session?.user) {
        redirect("/auth");
    }

    const result = await getWhatsAppStatus();

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <WorkspaceHeader
                userName={session.user.name || session.user.email || "Usuario"}
                userRole={session.user.role}
            />
            <WhatsAppConnectClient initialStatus={result.data} />
        </div>
    );
}

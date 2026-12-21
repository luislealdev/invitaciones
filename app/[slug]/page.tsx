import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlockType } from "@prisma/client";

import { getAttendanceByToken } from "@/actions/attendance";
import { getPublicInvitationBySlug } from "@/actions/invitation";
import { parseHeroContent } from "@/components/invitation-renderer/block-parsers";
import { InvitationCanvas } from "@/components/invitation-renderer/InvitationCanvas";
import { SoundtrackPlayer } from "@/components/invitation-renderer/SoundtrackPlayer";
import { BrandPulseLoader } from "@/components/saas/Loaders";

export const dynamic = "force-dynamic";

interface PublicInvitationPageProps {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PublicInvitationPageProps): Promise<Metadata> {
    const { slug } = await params;
    const result = await getPublicInvitationBySlug(slug);

    if (!result.ok || !result.data) {
        return { title: "Invitación no disponible | Invitta.Link" };
    }

    const heroBlock = result.data.blocks.find((block) => block.type === BlockType.HERO);
    const hero = heroBlock ? parseHeroContent(heroBlock.content) : null;
    const description = hero?.subtitle || `Estás invitado a ${result.data.name}`;
    // Las vistas previas de WhatsApp y redes requieren una URL absoluta (p. ej. Cloudinary).
    const image = hero?.heroImageUrl.startsWith("http") ? hero.heroImageUrl : undefined;

    return {
        title: `${result.data.name} | Invitta.Link`,
        description,
        openGraph: {
            title: result.data.name,
            description,
            ...(image && { images: [image] }),
        },
    };
}

export default async function PublicInvitationPage({
    params,
    searchParams,
}: PublicInvitationPageProps & { searchParams: Promise<{ g?: string }> }) {
    const [{ slug }, { g: guestToken }] = await Promise.all([params, searchParams]);
    const [result, attendanceResult] = await Promise.all([
        getPublicInvitationBySlug(slug),
        guestToken ? getAttendanceByToken(guestToken) : null,
    ]);

    if (!result.ok || !result.data) {
        notFound();
    }

    // El token solo vale para la invitación a la que pertenece.
    const attendance =
        attendanceResult?.data?.invitationId === result.data.id ? attendanceResult.data : null;

    return (
        <main className="min-h-dvh">
            <InvitationCanvas
                blocks={result.data.blocks}
                theme={result.data.theme}
                timezone={result.data.timezone}
                rsvp={
                    attendance
                        ? {
                            token: attendance.token,
                            status: attendance.status,
                            maxAttendees: attendance.maxAttendees,
                            attendeeCount: attendance.attendeeCount,
                            attendanceDeadline: attendance.attendanceDeadline,
                            guestName: attendance.guest.name,
                        }
                        : undefined
                }
            />
            {result.data.soundtrack && <SoundtrackPlayer src={result.data.soundtrack} />}
        </main>
    );
}

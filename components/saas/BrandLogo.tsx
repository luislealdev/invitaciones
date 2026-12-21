import Image from "next/image";

import { cn } from "@/lib/utils";

interface BrandLogoProps {
    size?: number;
    className?: string;
    priority?: boolean;
}

export function BrandLogo({
    size = 32,
    className,
    priority = false,
}: BrandLogoProps) {
    const src =
        size > 48
            ? "/logo/web-app-manifest-192x192.png"
            : "/logo/favicon-96x96.png";

    return (
        <Image
            src={src}
            alt="Invitta.Link"
            width={size}
            height={size}
            priority={priority}
            className={cn("shrink-0 object-contain", className)}
        />
    );
}

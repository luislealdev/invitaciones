"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Role } from "@prisma/client";
import {
    FolderHeart,
    LayoutTemplate,
    Loader2,
    LogOut,
    Menu,
    MessageCircle,
    MessageSquareHeart,
} from "lucide-react";

import { logout } from "@/actions/auth";
import { BrandLogo } from "./BrandLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";

interface WorkspaceHeaderProps {
    userName: string;
    userRole?: string;
}

const NAV_ITEMS = [
    {
        href: "/templates",
        label: "Plantillas",
        icon: LayoutTemplate,
    },
    {
        href: "/invitations",
        label: "Mis Invitaciones",
        icon: FolderHeart,
    },
    {
        href: "/messages",
        label: "Buzón",
        icon: MessageSquareHeart,
    },
    {
        href: "/whatsapp",
        label: "Mi WhatsApp",
        icon: MessageCircle,
    },
];

const isNavItemActive = (pathname: string, href: string): boolean => {
    if (href === "/messages") {
        return pathname.startsWith("/messages") || pathname.endsWith("/messages");
    }
    if (href === "/invitations") {
        return pathname.startsWith("/invitations") && !pathname.endsWith("/messages");
    }
    return pathname.startsWith(href);
};

interface LogoutSubmitButtonProps {
    fullWidth?: boolean;
}

function LogoutSubmitButton({ fullWidth = false }: LogoutSubmitButtonProps) {
    const { pending } = useFormStatus();

    return (
        <Button
            type="submit"
            variant="outline"
            size={fullWidth ? "default" : "sm"}
            disabled={pending}
            className={fullWidth ? "w-full gap-2 cursor-pointer" : "gap-1.5 cursor-pointer"}
        >
            {pending ? (
                <Loader2 className={fullWidth ? "size-4 animate-spin" : "size-3.5 animate-spin"} />
            ) : (
                <LogOut className={fullWidth ? "size-4" : "size-3.5"} />
            )}
            <span>{pending ? "Saliendo…" : "Salir"}</span>
        </Button>
    );
}

export function WorkspaceHeader({ userName, userRole }: WorkspaceHeaderProps) {
    const pathname = usePathname();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const isAdmin = userRole === Role.ADMIN;

    return (
        <header className="sticky top-0 z-30 w-full shrink-0 border-b border-border bg-card/95 backdrop-blur-md overflow-x-clip">
            <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
                <div className="flex items-center gap-6 min-w-0">
                    <Link href="/templates" className="flex items-center gap-2 shrink-0">
                        <BrandLogo size={32} className="size-8" priority />
                        <span className="text-lg font-bold tracking-tight text-foreground">
                            Invitta.Link
                        </span>
                    </Link>

                    <nav className="hidden md:flex items-center gap-1" aria-label="Navegación principal">
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const isActive = isNavItemActive(pathname, item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${isActive
                                            ? "bg-brand-2 text-foreground shadow-2xs"
                                            : "text-muted-foreground hover:bg-brand-5 hover:text-foreground"
                                        }`}
                                >
                                    <Icon className="size-3.5 shrink-0" />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {/* Acciones Desktop */}
                <div className="hidden md:flex items-center gap-2.5 shrink-0">
                    <div className="flex items-center gap-2 rounded-full border border-border bg-brand-5/70 px-3 py-1 text-xs">
                        <span className="font-medium text-foreground truncate max-w-[140px] lg:max-w-[200px]">
                            {userName}
                        </span>
                        {isAdmin && (
                            <Badge variant="secondary" className="bg-brand-1/40 text-foreground text-[10px]">
                                ADMIN
                            </Badge>
                        )}
                    </div>

                    <form action={logout}>
                        <LogoutSubmitButton />
                    </form>
                </div>

                {/* Botón Menú Móvil */}
                <div className="flex md:hidden items-center shrink-0">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-label="Abrir menú de navegación"
                        className="cursor-pointer"
                    >
                        <Menu className="size-4" />
                    </Button>
                </div>
            </div>

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetContent side="right" className="w-[280px] sm:w-[320px] p-0 flex flex-col">
                    <SheetHeader className="border-b border-border bg-brand-5/60 px-4 py-4 pr-12">
                        <div className="flex items-center gap-2">
                            <BrandLogo size={28} className="size-7" />
                            <SheetTitle className="text-base font-bold">Invitta.Link</SheetTitle>
                        </div>
                        <SheetDescription className="flex items-center gap-2 pt-1 text-xs">
                            <span className="font-medium text-foreground truncate">{userName}</span>
                            {isAdmin && (
                                <Badge variant="secondary" className="bg-brand-1/40 text-foreground text-[10px]">
                                    ADMIN
                                </Badge>
                            )}
                        </SheetDescription>
                    </SheetHeader>

                    <nav className="flex flex-col gap-1 px-3 py-3" aria-label="Navegación móvil">
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const isActive = isNavItemActive(pathname, item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive
                                            ? "bg-brand-2 text-foreground shadow-2xs"
                                            : "text-muted-foreground hover:bg-brand-5 hover:text-foreground"
                                        }`}
                                >
                                    <Icon className="size-4 shrink-0" />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    <SheetFooter className="border-t border-border bg-brand-5/40 p-4">
                        <form action={logout} className="w-full">
                            <LogoutSubmitButton fullWidth />
                        </form>
                    </SheetFooter>
                </SheetContent>
            </Sheet>
        </header>
    );
}

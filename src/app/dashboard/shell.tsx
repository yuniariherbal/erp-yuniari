"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { logout } from "@/actions/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
    BarChart3,
    TrendingUp,
    TrendingDown,
    ShoppingCart,
    Users,
    Wallet,
    FileSpreadsheet,
    LogOut,
    Menu,
    Package,
    Loader2,
    Truck,
    Briefcase,
    Lock,
    Receipt,
    Link2,
    type LucideIcon,
} from "lucide-react";
import { useState } from "react";

type NavItem = {
    href: string;
    label: string;
    icon: LucideIcon;
    restricted?: boolean;
    masterOnly?: boolean;
};

type NavGroup = {
    title: string;
    items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
    {
        title: "Ringkasan",
        items: [
            { href: "/dashboard", label: "Dashboard", icon: BarChart3, restricted: true },
            { href: "/dashboard/laporan", label: "Laporan", icon: FileSpreadsheet, restricted: true },
        ],
    },
    {
        title: "Penjualan & Katalog",
        items: [
            { href: "/dashboard/pos", label: "POS Kasir", icon: ShoppingCart },
            { href: "/dashboard/pos-b2b", label: "POS Invoice B2B", icon: Truck, restricted: true },
            { href: "/dashboard/produk", label: "Produk", icon: Package, restricted: true },
            { href: "/dashboard/mitra", label: "Mitra & Agen", icon: Briefcase, restricted: true },
            { href: "/dashboard/tagihan", label: "Data Tagihan", icon: Receipt, restricted: true },
        ],
    },
    {
        title: "Keuangan & SDM",
        items: [
            { href: "/dashboard/pendapatan", label: "Pendapatan", icon: TrendingUp },
            { href: "/dashboard/pengeluaran", label: "Pengeluaran", icon: TrendingDown },
            { href: "/dashboard/karyawan", label: "Karyawan", icon: Users, restricted: true },
            { href: "/dashboard/penggajian", label: "Penggajian", icon: Wallet, restricted: true },
        ],
    },
    {
        title: "Sistem",
        items: [
            { href: "/dashboard/short-url", label: "Short URL", icon: Link2, restricted: true },
            { href: "/dashboard/akun", label: "Manage Akun", icon: Lock, masterOnly: true },
        ],
    },
];

function SidebarContent({
    pathname,
    role,
    email,
    onNavigate,
    onLogout,
}: {
    pathname: string;
    role: string;
    email: string;
    onNavigate?: () => void;
    onLogout: () => void;
}) {
    return (
        <div className="flex h-full flex-col bg-card">
            {/* Brand */}
            <div className="flex items-center gap-3 px-4 h-16 shrink-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent ring-1 ring-border overflow-hidden shrink-0">
                    <Image
                        src="/favicon.png"
                        alt="Herbal Yuniari Logo"
                        width={48}
                        height={48}
                        className="h-full w-full object-cover"
                    />
                </div>
                <div className="min-w-0">
                    <p className="text-sm font-bold tracking-tight text-foreground truncate">ERP Yuniari</p>
                    <p className="text-[11px] text-muted-foreground font-medium">Herbal Business Suite</p>
                </div>
            </div>

            <Separator />

            {/* Grouped Navigation */}
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                {NAV_GROUPS.map((group) => {
                    const visibleItems = group.items.filter((item) => {
                        if (item.restricted && role === "Karyawan") return false;
                        if (item.masterOnly && role !== "Master") return false;
                        return true;
                    });
                    if (visibleItems.length === 0) return null;

                    return (
                        <div key={group.title} className="space-y-1">
                            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                                {group.title}
                            </p>
                            {visibleItems.map((item) => {
                                const isActive =
                                    item.href === "/dashboard"
                                        ? pathname === "/dashboard"
                                        : pathname === item.href || pathname.startsWith(`${item.href}/`);

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        prefetch={true}
                                        onClick={onNavigate}
                                        className={cn(
                                            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                                            isActive
                                                ? "bg-primary text-primary-foreground shadow-xs"
                                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                        )}
                                    >
                                        <item.icon className="h-4 w-4 shrink-0" />
                                        <span className="truncate">{item.label}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    );
                })}
            </nav>

            <Separator />

            {/* User profile & logout */}
            <div className="p-3 space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/70 px-3 py-2">
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate capitalize">{email}</p>
                        <p className="text-[11px] text-muted-foreground">Aktif</p>
                    </div>
                    <Badge
                        variant="outline"
                        className="text-[10px] font-semibold bg-card border-border shrink-0"
                    >
                        {role}
                    </Badge>
                </div>

                <form
                    action={async () => {
                        onLogout();
                        await logout();
                    }}
                >
                    <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-start gap-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        type="submit"
                    >
                        <LogOut className="h-4 w-4" />
                        Keluar
                    </Button>
                </form>
            </div>
        </div>
    );
}

export function DashboardShell({
    children,
    role,
    email,
}: {
    children: React.ReactNode;
    role: string;
    email: string;
}) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    if (isLoggingOut) {
        return (
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background">
                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                <h2 className="text-xl font-bold text-foreground">Terima Kasih, {email}!</h2>
                <p className="text-sm text-muted-foreground mt-1">Sedang keluar dari sistem...</p>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-background">
            {/* Desktop sidebar */}
            <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border fixed inset-y-0 z-30">
                <SidebarContent
                    pathname={pathname}
                    role={role}
                    email={email}
                    onLogout={() => setIsLoggingOut(true)}
                />
            </aside>

            {/* Mobile header */}
            <header className="lg:hidden fixed top-0 left-0 right-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 backdrop-blur-sm px-4">
                <div className="flex items-center gap-2.5">
                    <Sheet open={open} onOpenChange={setOpen}>
                        <SheetTrigger asChild>
                            <Button variant="ghost" size="icon" className="-ml-2 h-9 w-9">
                                <Menu className="h-5 w-5" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-64 p-0">
                            <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
                            <SidebarContent
                                pathname={pathname}
                                role={role}
                                email={email}
                                onNavigate={() => setOpen(false)}
                                onLogout={() => setIsLoggingOut(true)}
                            />
                        </SheetContent>
                    </Sheet>
                    <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-lg bg-accent ring-1 ring-border overflow-hidden flex items-center justify-center">
                            <Image src="/favicon.png" alt="Logo" width={40} height={40} className="h-full w-full object-cover" />
                        </div>
                        <span className="font-bold text-sm tracking-tight">ERP Yuniari</span>
                    </div>
                </div>
                <Badge variant="outline" className="text-[10px] font-semibold">
                    {role}
                </Badge>
            </header>

            {/* Main content */}
            <main className="flex-1 lg:pl-64 min-w-0">
                <div className="mx-auto max-w-7xl px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
                    {children}
                </div>
            </main>
        </div>
    );
}

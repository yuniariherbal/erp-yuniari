import Link from "next/link";
import { getDashboardStats } from "@/actions/data";
import { formatRupiah, formatDateShort } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    TrendingUp,
    TrendingDown,
    Wallet,
    Clock,
    ShoppingCart,
    ArrowUpRight,
    ArrowDownRight,
    FileSpreadsheet,
} from "lucide-react";
import { DashboardChart } from "./chart";
import { getCurrentUser } from "@/lib/supabase/server";

export default async function DashboardPage() {
    const user = await getCurrentUser();
    const userRole = (user?.user_metadata?.role as string) || "Karyawan";
    const userId = userRole === "Karyawan" ? user?.id : undefined;

    const stats = await getDashboardStats(userId);

    const monthLabel = new Intl.DateTimeFormat("id-ID", {
        month: "long",
        year: "numeric",
    }).format(new Date());

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        {userRole === "Karyawan"
                            ? `Rekap performa penjualan Anda — ${monthLabel}`
                            : `Ringkasan operasional & keuangan — ${monthLabel}`}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                        <Link href="/dashboard/pos">
                            <ShoppingCart className="mr-2 h-4 w-4" />
                            Buka POS Kasir
                        </Link>
                    </Button>
                    {userRole !== "Karyawan" && (
                        <Button asChild variant="outline" size="sm">
                            <Link href="/dashboard/laporan">
                                <FileSpreadsheet className="mr-2 h-4 w-4" />
                                Laporan
                            </Link>
                        </Button>
                    )}
                </div>
            </div>

            {/* KPI Grid */}
            <div className={`grid gap-4 sm:grid-cols-2 ${userRole === "Karyawan" ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
                <Card className="border border-border shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {userRole === "Karyawan" ? "Penjualan" : "Pendapatan"}
                        </CardTitle>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                            <TrendingUp className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                            {formatRupiah(stats.totalPendapatan)}
                        </p>
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 font-medium">
                            Bulan ini
                        </p>
                    </CardContent>
                </Card>

                <Card className="border border-border shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Pengeluaran
                        </CardTitle>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                            <TrendingDown className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                            {formatRupiah(stats.totalPengeluaran)}
                        </p>
                        <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 font-medium">
                            Operasional bulan ini
                        </p>
                    </CardContent>
                </Card>

                <Card className="border border-border shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {userRole === "Karyawan" ? "Estimasi Bersih" : "Laba / Rugi"}
                        </CardTitle>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400">
                            <Wallet className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p
                            className={`text-2xl font-bold tracking-tight tabular-nums ${
                                stats.profit >= 0 ? "text-foreground" : "text-destructive"
                            }`}
                        >
                            {formatRupiah(stats.profit)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 font-medium">
                            {stats.profit >= 0 ? "Surplus kas" : "Defisit kas"}
                        </p>
                    </CardContent>
                </Card>

                {userRole !== "Karyawan" && (
                    <Card className="border border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Gaji Pending
                            </CardTitle>
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                                <Clock className="h-4 w-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                                {stats.penggajianPending}
                            </p>
                            <Link
                                href="/dashboard/penggajian"
                                className="text-xs text-primary hover:underline mt-1 inline-block font-medium"
                            >
                                Lihat penggajian &rarr;
                            </Link>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Chart & Recent Transactions */}
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="border border-border shadow-none lg:col-span-2">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base font-semibold">Arus Kas 6 Bulan Terakhir</CardTitle>
                        <CardDescription className="text-xs">
                            Perbandingan total pendapatan dan pengeluaran per bulan
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <DashboardChart data={stats.chartData} />
                    </CardContent>
                </Card>

                <Card className="border border-border shadow-none flex flex-col">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold">Transaksi Terbaru</CardTitle>
                        <CardDescription className="text-xs">Aktivitas pemasukan & pengeluaran terakhir</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                        {stats.recentTransaksi.length === 0 ? (
                            <div className="flex h-full min-h-[220px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                                Belum ada transaksi
                            </div>
                        ) : (
                            <div className="divide-y divide-border">
                                {stats.recentTransaksi.map((t) => (
                                    <div key={`${t.tipe}-${t.id}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div
                                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                                    t.tipe === "pendapatan"
                                                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                                        : "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
                                                }`}
                                            >
                                                {t.tipe === "pendapatan" ? (
                                                    <ArrowUpRight className="h-4 w-4" />
                                                ) : (
                                                    <ArrowDownRight className="h-4 w-4" />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-foreground truncate">
                                                    {t.deskripsi || (t.tipe === "pendapatan" ? "Pendapatan" : "Pengeluaran")}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {formatDateShort(t.tanggal)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p
                                                className={`text-sm font-semibold tabular-nums ${
                                                    t.tipe === "pendapatan"
                                                        ? "text-emerald-700 dark:text-emerald-400"
                                                        : "text-rose-600 dark:text-rose-400"
                                                }`}
                                            >
                                                {t.tipe === "pendapatan" ? "+" : "-"}
                                                {formatRupiah(t.jumlah)}
                                            </p>
                                            <Badge
                                                variant="outline"
                                                className="text-[10px] font-medium px-1.5 py-0 h-4 mt-0.5"
                                            >
                                                {t.metode_pembayaran || (t.tipe === "pendapatan" ? "Masuk" : "Keluar")}
                                            </Badge>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

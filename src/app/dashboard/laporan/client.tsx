"use client";

import { useState, useMemo } from "react";
import { formatRupiah, MONTHS, formatDateShort } from "@/lib/format";
import { exportToExcel } from "@/lib/export";
import type { Pendapatan, Pengeluaran } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, BarChart4, Plus, Minus } from "lucide-react";

export function LaporanClient({
    pendapatan,
    pengeluaran,
}: {
    pendapatan: Pendapatan[];
    pengeluaran: Pengeluaran[];
}) {
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    const [bulan, setBulan] = useState(currentMonth);
    const [tahun, setTahun] = useState(currentYear);

    const {
        filteredPendapatan,
        filteredPengeluaran,
        totalPendapatan,
        totalPengeluaran,
        labaBersih,
        pendapatanByKategori,
        pengeluaranByKategori,
    } = useMemo(() => {
        const fP = pendapatan.filter((p) => {
            const d = new Date(p.tanggal);
            return d.getMonth() + 1 === bulan && d.getFullYear() === tahun;
        });
        const fK = pengeluaran.filter((p) => {
            const d = new Date(p.tanggal);
            return d.getMonth() + 1 === bulan && d.getFullYear() === tahun;
        });

        const tP = fP.reduce((sum, p) => sum + p.jumlah, 0);
        const tK = fK.reduce((sum, p) => sum + p.jumlah, 0);

        const pKat: Record<string, number> = {};
        for (const curr of fP) {
            const kName = curr.kategori?.nama || "Tanpa Kategori";
            pKat[kName] = (pKat[kName] || 0) + curr.jumlah;
        }

        const kKat: Record<string, number> = {};
        for (const curr of fK) {
            const kName = curr.kategori?.nama || "Tanpa Kategori";
            kKat[kName] = (kKat[kName] || 0) + curr.jumlah;
        }

        return {
            filteredPendapatan: fP,
            filteredPengeluaran: fK,
            totalPendapatan: tP,
            totalPengeluaran: tK,
            labaBersih: tP - tK,
            pendapatanByKategori: pKat,
            pengeluaranByKategori: kKat,
        };
    }, [pendapatan, pengeluaran, bulan, tahun]);

    function exportLabaRugi() {
        const data = [
            { Deskripsi: "PENDAPATAN", Jumlah: "" },
            ...Object.entries(pendapatanByKategori).map(([k, v]) => ({ Deskripsi: `  - ${k}`, Jumlah: v })),
            { Deskripsi: "Total Pendapatan", Jumlah: totalPendapatan },
            { Deskripsi: "", Jumlah: "" },
            { Deskripsi: "PENGELUARAN", Jumlah: "" },
            ...Object.entries(pengeluaranByKategori).map(([k, v]) => ({ Deskripsi: `  - ${k}`, Jumlah: v })),
            { Deskripsi: "Total Pengeluaran", Jumlah: totalPengeluaran },
            { Deskripsi: "", Jumlah: "" },
            { Deskripsi: "LABA/RUGI BERSIH", Jumlah: labaBersih },
        ];
        exportToExcel(data, `LabaRugi_${MONTHS[bulan - 1]}_${tahun}`);
    }

    function exportDetail(tipe: "pendapatan" | "pengeluaran") {
        const source = tipe === "pendapatan" ? filteredPendapatan : filteredPengeluaran;
        const data = source.map((d) => ({
            Tanggal: d.tanggal,
            Deskripsi: d.deskripsi,
            Kategori: d.kategori?.nama || "-",
            Metode: d.metode_pembayaran || "-",
            Jumlah: d.jumlah,
            Catatan: d.catatan || "-",
        }));
        exportToExcel(data, `Detail_${tipe}_${MONTHS[bulan - 1]}_${tahun}`);
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Laporan Keuangan</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Ringkasan laba rugi & rincian arus kas bulanan
                    </p>
                </div>
                <div className="flex gap-1.5 p-1 bg-card rounded-lg border border-border items-center w-full sm:w-auto">
                    <Select value={String(bulan)} onValueChange={(v) => setBulan(Number(v))}>
                        <SelectTrigger className="flex-1 sm:w-[130px] h-8 border-0 bg-transparent shadow-none focus:ring-0 text-sm">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {MONTHS.map((m, i) => (
                                <SelectItem key={m} value={String(i + 1)}>
                                    {m}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <div className="w-px h-5 bg-border" />
                    <Select value={String(tahun)} onValueChange={(v) => setTahun(Number(v))}>
                        <SelectTrigger className="flex-1 sm:w-[96px] h-8 border-0 bg-transparent shadow-none focus:ring-0 text-sm">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => (
                                <SelectItem key={y} value={String(y)}>
                                    {y}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* KPI Summary */}
            <div className="grid gap-4 sm:grid-cols-3">
                <Card className="border border-border shadow-none">
                    <CardContent className="p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Total Pendapatan
                        </p>
                        <p className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                            {formatRupiah(totalPendapatan)}
                        </p>
                    </CardContent>
                </Card>
                <Card className="border border-border shadow-none">
                    <CardContent className="p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Total Pengeluaran
                        </p>
                        <p className="text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                            {formatRupiah(totalPengeluaran)}
                        </p>
                    </CardContent>
                </Card>
                <Card className="border border-border shadow-none">
                    <CardContent className="p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Laba / Rugi Bersih
                        </p>
                        <p
                            className={`text-2xl font-bold tabular-nums mt-1 ${
                                labaBersih >= 0 ? "text-foreground" : "text-destructive"
                            }`}
                        >
                            {formatRupiah(labaBersih)}
                        </p>
                    </CardContent>
                </Card>
            </div>

            <Tabs defaultValue="laba-rugi" className="w-full">
                <TabsList className="grid w-full sm:w-auto sm:inline-grid grid-cols-3 mb-2">
                    <TabsTrigger value="laba-rugi">Laba Rugi</TabsTrigger>
                    <TabsTrigger value="pendapatan">Pemasukan ({filteredPendapatan.length})</TabsTrigger>
                    <TabsTrigger value="pengeluaran">Pengeluaran ({filteredPengeluaran.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="laba-rugi">
                    <Card className="border border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-border">
                            <div>
                                <CardTitle className="text-base font-semibold">Laporan Laba Rugi</CardTitle>
                                <CardDescription className="text-xs">
                                    Periode {MONTHS[bulan - 1]} {tahun}
                                </CardDescription>
                            </div>
                            <Button size="sm" variant="outline" onClick={exportLabaRugi}>
                                <Download className="mr-2 h-4 w-4" /> Export Excel
                            </Button>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                            <div>
                                <h4 className="font-semibold text-emerald-700 dark:text-emerald-400 uppercase mb-3 flex items-center text-xs tracking-wider">
                                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Pendapatan
                                </h4>
                                {Object.keys(pendapatanByKategori).length === 0 ? (
                                    <p className="text-muted-foreground text-xs ml-5">Tidak ada data</p>
                                ) : (
                                    <div className="space-y-1.5 ml-2 sm:ml-5">
                                        {Object.entries(pendapatanByKategori).map(([k, v]) => (
                                            <div key={k} className="flex justify-between text-sm py-1.5 border-b border-dashed border-border">
                                                <span className="text-muted-foreground">{k}</span>
                                                <span className="font-medium tabular-nums">{formatRupiah(v)}</span>
                                            </div>
                                        ))}
                                        <div className="flex justify-between text-sm py-2.5 font-semibold bg-emerald-50/70 dark:bg-emerald-950/30 px-3 rounded-lg mt-2">
                                            <span>Total Pendapatan</span>
                                            <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                                                {formatRupiah(totalPendapatan)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div>
                                <h4 className="font-semibold text-rose-600 dark:text-rose-400 uppercase mb-3 flex items-center text-xs tracking-wider">
                                    <Minus className="mr-1.5 h-3.5 w-3.5" /> Pengeluaran
                                </h4>
                                {Object.keys(pengeluaranByKategori).length === 0 ? (
                                    <p className="text-muted-foreground text-xs ml-5">Tidak ada data</p>
                                ) : (
                                    <div className="space-y-1.5 ml-2 sm:ml-5">
                                        {Object.entries(pengeluaranByKategori).map(([k, v]) => (
                                            <div key={k} className="flex justify-between text-sm py-1.5 border-b border-dashed border-border">
                                                <span className="text-muted-foreground">{k}</span>
                                                <span className="font-medium tabular-nums">{formatRupiah(v)}</span>
                                            </div>
                                        ))}
                                        <div className="flex justify-between text-sm py-2.5 font-semibold bg-rose-50/70 dark:bg-rose-950/30 px-3 rounded-lg mt-2">
                                            <span>Total Pengeluaran</span>
                                            <span className="text-rose-600 dark:text-rose-400 tabular-nums">
                                                {formatRupiah(totalPengeluaran)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div
                                className={`p-4 rounded-xl flex justify-between items-center text-base font-bold ${
                                    labaBersih >= 0
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-destructive text-white"
                                }`}
                            >
                                <span>LABA BERSIH OPERASIONAL</span>
                                <span className="tabular-nums">{formatRupiah(labaBersih)}</span>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="pendapatan">
                    <Card className="border border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-border">
                            <div>
                                <CardTitle className="text-base font-semibold">Detail Pendapatan</CardTitle>
                                <CardDescription className="text-xs">
                                    Pemasukan bulan {MONTHS[bulan - 1]} {tahun}
                                </CardDescription>
                            </div>
                            <Button size="sm" variant="outline" onClick={() => exportDetail("pendapatan")}>
                                <Download className="mr-2 h-4 w-4" /> Export
                            </Button>
                        </CardHeader>
                        <CardContent className="p-0">
                            {filteredPendapatan.length === 0 ? (
                                <div className="p-10 text-center text-muted-foreground space-y-2">
                                    <BarChart4 className="h-9 w-9 mx-auto opacity-30" />
                                    <p className="text-sm">Tidak ada pendapatan di bulan ini</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-border max-h-[500px] overflow-y-auto">
                                    {filteredPendapatan.map((p) => (
                                        <div key={p.id} className="p-4 flex justify-between items-center hover:bg-muted/30 transition-colors">
                                            <div>
                                                <p className="font-medium text-sm">{p.deskripsi}</p>
                                                <p className="text-xs text-muted-foreground mt-0.5">
                                                    {formatDateShort(p.tanggal)} • {p.kategori?.nama || "Tanpa Kategori"}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-semibold text-emerald-700 dark:text-emerald-400 text-sm tabular-nums">
                                                    +{formatRupiah(p.jumlah)}
                                                </p>
                                                <p className="text-xs text-muted-foreground">{p.metode_pembayaran || "-"}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="pengeluaran">
                    <Card className="border border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-border">
                            <div>
                                <CardTitle className="text-base font-semibold">Detail Pengeluaran</CardTitle>
                                <CardDescription className="text-xs">
                                    Pengeluaran bulan {MONTHS[bulan - 1]} {tahun}
                                </CardDescription>
                            </div>
                            <Button size="sm" variant="outline" onClick={() => exportDetail("pengeluaran")}>
                                <Download className="mr-2 h-4 w-4" /> Export
                            </Button>
                        </CardHeader>
                        <CardContent className="p-0">
                            {filteredPengeluaran.length === 0 ? (
                                <div className="p-10 text-center text-muted-foreground space-y-2">
                                    <BarChart4 className="h-9 w-9 mx-auto opacity-30" />
                                    <p className="text-sm">Tidak ada pengeluaran di bulan ini</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-border max-h-[500px] overflow-y-auto">
                                    {filteredPengeluaran.map((p) => (
                                        <div key={p.id} className="p-4 flex justify-between items-center hover:bg-muted/30 transition-colors">
                                            <div>
                                                <p className="font-medium text-sm">{p.deskripsi}</p>
                                                <p className="text-xs text-muted-foreground mt-0.5">
                                                    {formatDateShort(p.tanggal)} • {p.kategori?.nama || "Tanpa Kategori"}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-semibold text-rose-600 dark:text-rose-400 text-sm tabular-nums">
                                                    -{formatRupiah(p.jumlah)}
                                                </p>
                                                <p className="text-xs text-muted-foreground">{p.metode_pembayaran || "-"}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}

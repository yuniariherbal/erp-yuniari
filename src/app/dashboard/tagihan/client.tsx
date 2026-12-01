"use client";

import { useState, useMemo } from "react";
import { updateTransaksiB2B } from "@/actions/data";
import { exportToExcel } from "@/lib/export";
import type { TransaksiB2B, Mitra } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Pencil, Search, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { formatRupiah, formatDate } from "@/lib/format";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function TagihanClient({
    data: initialData,
    mitraList,
    initialMitraId,
}: {
    data: TransaksiB2B[];
    mitraList: Mitra[];
    initialMitraId?: string;
}) {
    const router = useRouter();
    const [items, setItems] = useState<TransaksiB2B[]>(initialData);
    const [prevInitial, setPrevInitial] = useState(initialData);
    if (initialData !== prevInitial) {
        setPrevInitial(initialData);
        setItems(initialData);
    }
    const [editing, setEditing] = useState<TransaksiB2B | null>(null);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [selectedMitraId, setSelectedMitraId] = useState(initialMitraId || "all");
    const [filterStatus, setFilterStatus] = useState("all");

    const { filteredData, totalTagihan, totalDibayar, totalSisa } = useMemo(() => {
        const q = search.trim().toLowerCase();
        const filtered: TransaksiB2B[] = [];
        let sumTagihan = 0;
        let sumDibayar = 0;
        let sumSisa = 0;

        for (const d of items) {
            const matchSearch =
                !q ||
                d.nomor_transaksi.toLowerCase().includes(q) ||
                (d.mitra?.nama || "").toLowerCase().includes(q);
            const matchStatus = filterStatus === "all" || d.status_pembayaran === filterStatus;
            if (matchSearch && matchStatus) {
                filtered.push(d);
                sumTagihan += d.total_tagihan;
                sumDibayar += d.jumlah_dibayar;
                sumSisa += Math.max(0, d.sisa_tagihan);
            }
        }

        return {
            filteredData: filtered,
            totalTagihan: sumTagihan,
            totalDibayar: sumDibayar,
            totalSisa: sumSisa,
        };
    }, [items, search, filterStatus]);

    async function handleUpdate(formData: FormData) {
        if (saving) return;
        setSaving(true);
        const result = await updateTransaksiB2B(formData);
        setSaving(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        if (result.data) {
            const updated = result.data as TransaksiB2B;
            setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        }
        toast.success("Status tagihan diperbarui");
        setEditing(null);
    }

    function handleMitraChange(value: string) {
        setSelectedMitraId(value);
        if (value === "all") {
            router.push("/dashboard/tagihan");
        } else {
            router.push(`/dashboard/tagihan?mitraId=${value}`);
        }
    }

    function handleExport() {
        const exportData = filteredData.map((d) => ({
            Tanggal: formatDate(d.tanggal),
            "No. Transaksi": d.nomor_transaksi,
            Mitra: d.mitra?.nama || "-",
            Total: d.total_tagihan,
            Dibayar: d.jumlah_dibayar,
            Retur: d.nominal_retur || 0,
            Sisa: d.sisa_tagihan,
            Status: d.status_pembayaran,
        }));
        exportToExcel(exportData, `tagihan_${new Date().toISOString().slice(0, 10)}`);
        toast.success("File Excel berhasil diunduh");
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Data Tagihan B2B</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Pantau pembayaran invoice, DP, dan retur mitra
                    </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleExport}>
                    <Download className="mr-2 h-4 w-4" /> Export Excel
                </Button>
            </div>

            {/* KPI Strip */}
            <div className="grid gap-4 sm:grid-cols-3">
                <Card className="border border-border shadow-none">
                    <CardContent className="p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Tagihan</p>
                        <p className="text-xl font-bold tabular-nums mt-1">{formatRupiah(totalTagihan)}</p>
                    </CardContent>
                </Card>
                <Card className="border border-border shadow-none">
                    <CardContent className="p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sudah Dibayar</p>
                        <p className="text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                            {formatRupiah(totalDibayar)}
                        </p>
                    </CardContent>
                </Card>
                <Card className="border border-border shadow-none">
                    <CardContent className="p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sisa Piutang</p>
                        <p className="text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                            {formatRupiah(totalSisa)}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Cari nomor transaksi atau nama mitra..."
                        className="pl-9 bg-card"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
                <Select value={selectedMitraId} onValueChange={handleMitraChange}>
                    <SelectTrigger className="w-full md:w-52 bg-card">
                        <SelectValue placeholder="Semua Mitra" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Semua Mitra</SelectItem>
                        {mitraList.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                                {m.nama}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-full md:w-44 bg-card">
                        <SelectValue placeholder="Semua Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Semua Status</SelectItem>
                        <SelectItem value="Lunas">Lunas</SelectItem>
                        <SelectItem value="DP/Parsial">DP / Parsial</SelectItem>
                        <SelectItem value="Belum Bayar">Belum Bayar</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Table */}
            <Card className="border border-border shadow-none overflow-hidden">
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/50 hover:bg-muted/50">
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>No. Invoice</TableHead>
                                    <TableHead>Mitra</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                    <TableHead className="text-right">Dibayar</TableHead>
                                    <TableHead className="text-right hidden md:table-cell">Retur</TableHead>
                                    <TableHead className="text-right">Sisa</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="w-[56px] text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                                            Tidak ada data tagihan
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredData.map((d) => (
                                        <TableRow key={d.id} className="hover:bg-muted/30">
                                            <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                                                {formatDate(d.tanggal)}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs font-semibold">{d.nomor_transaksi}</TableCell>
                                            <TableCell className="text-sm font-medium">{d.mitra?.nama || "-"}</TableCell>
                                            <TableCell className="text-right text-sm tabular-nums whitespace-nowrap">
                                                {formatRupiah(d.total_tagihan)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm tabular-nums text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">
                                                {formatRupiah(d.jumlah_dibayar)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm tabular-nums text-amber-600 hidden md:table-cell whitespace-nowrap">
                                                {formatRupiah(d.nominal_retur || 0)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm tabular-nums text-rose-600 dark:text-rose-400 font-semibold whitespace-nowrap">
                                                {formatRupiah(d.sisa_tagihan)}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        d.status_pembayaran === "Lunas"
                                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                            : d.status_pembayaran === "DP/Parsial"
                                                            ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400"
                                                            : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400"
                                                    }
                                                >
                                                    {d.status_pembayaran}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                                    onClick={() => setEditing(d)}
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Dialog open={!!editing} onOpenChange={(v) => !v && !saving && setEditing(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Status Tagihan</DialogTitle>
                    </DialogHeader>
                    {editing && (
                        <form key={editing.id} action={handleUpdate} className="space-y-4 pt-2">
                            <input type="hidden" name="id" value={editing.id} />
                            <input type="hidden" name="total_tagihan" value={editing.total_tagihan} />

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label>Nomor Invoice</Label>
                                    <Input value={editing.nomor_transaksi} disabled />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Total Tagihan</Label>
                                    <Input value={formatRupiah(editing.total_tagihan)} disabled />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="jumlah_dibayar">Jumlah Dibayar (Rp)</Label>
                                <Input
                                    id="jumlah_dibayar"
                                    name="jumlah_dibayar"
                                    type="number"
                                    defaultValue={editing.jumlah_dibayar}
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="nominal_retur">Nominal Retur (Rp)</Label>
                                <Input
                                    id="nominal_retur"
                                    name="nominal_retur"
                                    type="number"
                                    defaultValue={editing.nominal_retur || 0}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="catatan">Catatan</Label>
                                <Input
                                    id="catatan"
                                    name="catatan"
                                    defaultValue={editing.catatan || ""}
                                    placeholder="Keterangan pembayaran/retur"
                                />
                            </div>

                            <div className="bg-muted/50 border border-border p-3.5 rounded-lg space-y-1">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Sisa Tagihan Saat Ini</span>
                                    <span className="font-bold tabular-nums text-rose-600">
                                        {formatRupiah(editing.sisa_tagihan)}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Status otomatis menjadi Lunas apabila sisa tagihan ≤ 0.
                                </p>
                            </div>

                            <DialogFooter>
                                <Button type="submit" className="w-full" disabled={saving}>
                                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Simpan Perubahan
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

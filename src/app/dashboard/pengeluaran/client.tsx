"use client";

import { useState, useMemo } from "react";
import { upsertPengeluaran, deletePengeluaran } from "@/actions/data";
import { exportToExcel } from "@/lib/export";
import { formatRupiah, formatDateShort, METODE_PEMBAYARAN } from "@/lib/format";
import type { Pengeluaran, Kategori } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Download, Trash2, Pencil, TrendingDown, Search, Loader2, X } from "lucide-react";
import { toast } from "sonner";

export function PengeluaranClient({
    data: initialData,
    kategoriList,
}: {
    data: Pengeluaran[];
    kategoriList: Kategori[];
}) {
    const [items, setItems] = useState<Pengeluaran[]>(initialData);
    const [prevInitial, setPrevInitial] = useState(initialData);
    if (initialData !== prevInitial) {
        setPrevInitial(initialData);
        setItems(initialData);
    }
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Pengeluaran | null>(null);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [filterKategori, setFilterKategori] = useState("all");

    const { totalBulanIni, totalFiltered, filteredItems } = useMemo(() => {
        const now = new Date();
        const bulanIni = now.getMonth() + 1;
        const tahunIni = now.getFullYear();

        let monthSum = 0;
        const q = search.trim().toLowerCase();
        const filtered: Pengeluaran[] = [];
        let filteredSum = 0;

        for (const d of items) {
            const dt = new Date(d.tanggal);
            if (dt.getMonth() + 1 === bulanIni && dt.getFullYear() === tahunIni) {
                monthSum += d.jumlah;
            }
            const matchSearch =
                !q ||
                d.deskripsi.toLowerCase().includes(q) ||
                (d.metode_pembayaran || "").toLowerCase().includes(q) ||
                (d.kategori?.nama || "").toLowerCase().includes(q);
            const matchKat = filterKategori === "all" || d.kategori_id === filterKategori;
            if (matchSearch && matchKat) {
                filtered.push(d);
                filteredSum += d.jumlah;
            }
        }

        return { totalBulanIni: monthSum, totalFiltered: filteredSum, filteredItems: filtered };
    }, [items, search, filterKategori]);

    async function handleSubmit(formData: FormData) {
        if (saving) return;
        setSaving(true);
        if (editing) formData.set("id", editing.id);

        const result = await upsertPengeluaran(formData);
        setSaving(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        if (result.data) {
            const saved = result.data as Pengeluaran;
            setItems((prev) => {
                if (editing) {
                    return prev.map((item) => (item.id === saved.id ? saved : item));
                }
                return [saved, ...prev].sort(
                    (a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()
                );
            });
        }

        toast.success(editing ? "Pengeluaran diperbarui" : "Pengeluaran ditambahkan");
        setOpen(false);
        setEditing(null);
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus catatan pengeluaran ini?")) return;
        const snapshot = items;
        setItems((prev) => prev.filter((item) => item.id !== id));

        const result = await deletePengeluaran(id);
        if (result.error) {
            setItems(snapshot);
            toast.error(result.error);
        } else {
            toast.success("Pengeluaran dihapus");
        }
    }

    function handleExport() {
        const exportData = filteredItems.map((d) => ({
            Tanggal: formatDateShort(d.tanggal),
            Deskripsi: d.deskripsi,
            Kategori: d.kategori?.nama || "-",
            Jumlah: d.jumlah,
            "Metode Pembayaran": d.metode_pembayaran || "-",
            Catatan: d.catatan || "-",
        }));
        exportToExcel(exportData, `pengeluaran_${new Date().toISOString().slice(0, 10)}`);
        toast.success("File Excel berhasil diunduh");
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Pengeluaran</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">Kelola semua biaya & pengeluaran operasional</p>
                </div>
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <Button variant="outline" size="sm" onClick={handleExport} className="flex-1 sm:flex-initial">
                        <Download className="mr-2 h-4 w-4" /> Export Excel
                    </Button>
                    <Dialog
                        open={open}
                        onOpenChange={(v) => {
                            if (!saving) {
                                setOpen(v);
                                if (!v) setEditing(null);
                            }
                        }}
                    >
                        <DialogTrigger asChild>
                            <Button size="sm" variant="destructive" className="flex-1 sm:flex-initial">
                                <Plus className="mr-2 h-4 w-4" /> Tambah Pengeluaran
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{editing ? "Edit" : "Tambah"} Pengeluaran</DialogTitle>
                            </DialogHeader>
                            <form key={editing?.id || "new"} action={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Tanggal</Label>
                                        <Input
                                            type="date"
                                            name="tanggal"
                                            defaultValue={editing?.tanggal || new Date().toISOString().slice(0, 10)}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Jumlah (Rp)</Label>
                                        <Input
                                            type="number"
                                            name="jumlah"
                                            defaultValue={editing?.jumlah}
                                            placeholder="0"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Deskripsi</Label>
                                    <Input
                                        name="deskripsi"
                                        defaultValue={editing?.deskripsi}
                                        placeholder="Contoh: Beli bahan baku, ongkir, listrik"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Kategori</Label>
                                        <Select name="kategori_id" defaultValue={editing?.kategori_id || "none"}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih kategori" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">Tanpa Kategori</SelectItem>
                                                {kategoriList.map((k) => (
                                                    <SelectItem key={k.id} value={k.id}>
                                                        {k.nama}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Metode Pembayaran</Label>
                                        <Select name="metode_pembayaran" defaultValue={editing?.metode_pembayaran || "Cash"}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih metode" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {METODE_PEMBAYARAN.map((m) => (
                                                    <SelectItem key={m} value={m}>
                                                        {m}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Catatan</Label>
                                    <Textarea
                                        name="catatan"
                                        defaultValue={editing?.catatan || ""}
                                        placeholder="Catatan tambahan (opsional)"
                                        rows={2}
                                    />
                                </div>
                                <Button type="submit" variant="destructive" className="w-full" disabled={saving}>
                                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {editing ? "Simpan Perubahan" : "Simpan Pengeluaran"}
                                </Button>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Summary Strip */}
            <div className="grid gap-4 sm:grid-cols-2">
                <Card className="border border-border shadow-none">
                    <CardContent className="p-5 flex items-center justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Pengeluaran Bulan Ini
                            </p>
                            <p className="text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                                {formatRupiah(totalBulanIni)}
                            </p>
                        </div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                            <TrendingDown className="h-5 w-5" />
                        </div>
                    </CardContent>
                </Card>
                <Card className="border border-border shadow-none">
                    <CardContent className="p-5 flex items-center justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Total Ditampilkan ({filteredItems.length} transaksi)
                            </p>
                            <p className="text-2xl font-bold tabular-nums text-foreground mt-1">
                                {formatRupiah(totalFiltered)}
                            </p>
                        </div>
                        <Badge variant="outline" className="text-xs font-medium">
                            {search || filterKategori !== "all" ? "Terfilter" : "Semua Data"}
                        </Badge>
                    </CardContent>
                </Card>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari deskripsi, kategori, atau metode..."
                        className="pl-9 bg-card"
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
                <Select value={filterKategori} onValueChange={setFilterKategori}>
                    <SelectTrigger className="w-full sm:w-52 bg-card">
                        <SelectValue placeholder="Semua Kategori" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Semua Kategori</SelectItem>
                        {kategoriList.map((k) => (
                            <SelectItem key={k.id} value={k.id}>
                                {k.nama}
                            </SelectItem>
                        ))}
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
                                    <TableHead className="w-[120px]">Tanggal</TableHead>
                                    <TableHead>Deskripsi</TableHead>
                                    <TableHead className="hidden sm:table-cell">Kategori</TableHead>
                                    <TableHead className="hidden md:table-cell">Metode</TableHead>
                                    <TableHead className="text-right">Jumlah</TableHead>
                                    <TableHead className="w-[84px] text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredItems.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                                            {search || filterKategori !== "all"
                                                ? "Tidak ada data yang cocok dengan filter"
                                                : "Belum ada data pengeluaran"}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredItems.map((d) => (
                                        <TableRow key={d.id} className="hover:bg-muted/30">
                                            <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                                                {formatDateShort(d.tanggal)}
                                            </TableCell>
                                            <TableCell>
                                                <p className="text-sm font-medium text-foreground">{d.deskripsi}</p>
                                                {d.catatan && (
                                                    <p className="text-xs text-muted-foreground line-clamp-1">{d.catatan}</p>
                                                )}
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell">
                                                <Badge variant="outline" className="text-xs font-medium">
                                                    {d.kategori?.nama || "-"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                                                {d.metode_pembayaran || "-"}
                                            </TableCell>
                                            <TableCell className="text-right text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400 whitespace-nowrap">
                                                -{formatRupiah(d.jumlah)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                                        onClick={() => {
                                                            setEditing(d);
                                                            setOpen(true);
                                                        }}
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                        onClick={() => handleDelete(d.id)}
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

"use client";

import { useState, useMemo } from "react";
import { upsertProduk, deleteProduk } from "@/actions/data";
import { exportToExcel } from "@/lib/export";
import { formatRupiah } from "@/lib/format";
import type { Produk, Kategori } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Download, Trash2, Pencil, Package, ListFilter, Search, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

export function ProdukClient({
    data: initialData,
    kategoriList,
}: {
    data: Produk[];
    kategoriList: Kategori[];
}) {
    const [items, setItems] = useState<Produk[]>(initialData);
    const [prevInitial, setPrevInitial] = useState(initialData);
    if (initialData !== prevInitial) {
        setPrevInitial(initialData);
        setItems(initialData);
    }
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Produk | null>(null);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [filterKategori, setFilterKategori] = useState("all");

    const { filteredItems, lowStockCount, outOfStockCount } = useMemo(() => {
        const q = search.trim().toLowerCase();
        let low = 0;
        let out = 0;
        const filtered: Produk[] = [];

        for (const p of items) {
            if (p.stok <= 0) out++;
            else if (p.stok <= 5) low++;

            const matchSearch =
                !q ||
                p.nama.toLowerCase().includes(q) ||
                (p.deskripsi || "").toLowerCase().includes(q) ||
                (p.kategori?.nama || "").toLowerCase().includes(q);
            const matchKat = filterKategori === "all" || p.kategori_id === filterKategori;
            if (matchSearch && matchKat) filtered.push(p);
        }

        return { filteredItems: filtered, lowStockCount: low, outOfStockCount: out };
    }, [items, search, filterKategori]);

    async function handleSubmit(formData: FormData) {
        if (saving) return;
        setSaving(true);
        if (editing) formData.set("id", editing.id);

        const result = await upsertProduk(formData);
        setSaving(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        if (result.data) {
            const saved = result.data as Produk;
            setItems((prev) => {
                if (editing) {
                    return prev.map((item) => (item.id === saved.id ? saved : item));
                }
                return [...prev, saved].sort((a, b) => a.nama.localeCompare(b.nama));
            });
        }

        toast.success(editing ? "Produk diperbarui" : "Produk ditambahkan");
        setOpen(false);
        setEditing(null);
    }

    async function handleDelete(id: string) {
        if (!confirm("Nonaktifkan produk ini? Riwayat transaksi lama tetap aman.")) return;
        const snapshot = items;
        setItems((prev) => prev.filter((item) => item.id !== id));

        const result = await deleteProduk(id);
        if (result.error) {
            setItems(snapshot);
            toast.error(result.error);
        } else {
            toast.success("Produk dinonaktifkan");
        }
    }

    function handleExport() {
        const exportData = filteredItems.map((d) => ({
            Nama: d.nama,
            Kategori: d.kategori?.nama || "-",
            Deskripsi: d.deskripsi || "-",
            Harga: d.harga,
            Stok: d.stok,
            Satuan: d.satuan,
            Status: d.stok > 0 ? "Tersedia" : "Habis",
        }));
        exportToExcel(exportData, `produk_${new Date().toISOString().slice(0, 10)}`);
        toast.success("File Excel berhasil diunduh");
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Katalog Produk</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        {items.length} produk aktif
                        {lowStockCount > 0 ? ` • ${lowStockCount} stok menipis` : ""}
                        {outOfStockCount > 0 ? ` • ${outOfStockCount} habis` : ""}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <Button variant="outline" size="sm" onClick={handleExport} className="flex-1 sm:flex-initial">
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" size="sm" asChild className="flex-1 sm:flex-initial">
                        <Link href="/dashboard/produk/kategori">
                            <ListFilter className="mr-2 h-4 w-4" /> Kategori
                        </Link>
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
                            <Button size="sm" className="flex-1 sm:flex-initial">
                                <Plus className="mr-2 h-4 w-4" /> Tambah Produk
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{editing ? "Edit" : "Tambah"} Produk / Layanan</DialogTitle>
                            </DialogHeader>
                            <form key={editing?.id || "new"} action={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label>Nama Barang / Jasa</Label>
                                    <Input
                                        name="nama"
                                        defaultValue={editing?.nama}
                                        placeholder="Contoh: Madu Herbal 500ml"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Harga Jual (Rp)</Label>
                                        <Input type="number" name="harga" defaultValue={editing?.harga} placeholder="0" required />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Satuan</Label>
                                        <Input name="satuan" defaultValue={editing?.satuan || "pcs"} placeholder="pcs, botol, box" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Stok</Label>
                                        <Input type="number" name="stok" defaultValue={editing?.stok ?? 0} placeholder="0" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Kategori</Label>
                                        <Select name="kategori_id" defaultValue={editing?.kategori_id || "none"}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih Kategori" />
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
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Deskripsi</Label>
                                    <Textarea
                                        name="deskripsi"
                                        defaultValue={editing?.deskripsi || ""}
                                        placeholder="Keterangan singkat produk (opsional)"
                                        rows={2}
                                    />
                                </div>
                                <Button type="submit" className="w-full" disabled={saving}>
                                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {editing ? "Simpan Perubahan" : "Simpan Produk"}
                                </Button>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama produk atau deskripsi..."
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
                                    <TableHead className="min-w-[180px]">Produk</TableHead>
                                    <TableHead className="hidden md:table-cell">Kategori</TableHead>
                                    <TableHead className="text-right">Harga</TableHead>
                                    <TableHead className="text-center">Stok</TableHead>
                                    <TableHead className="hidden sm:table-cell">Status</TableHead>
                                    <TableHead className="w-[84px] text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredItems.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                                            <div className="flex flex-col items-center justify-center space-y-2.5">
                                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
                                                    <Package className="h-5 w-5 text-muted-foreground" />
                                                </div>
                                                <p className="text-sm">
                                                    {search || filterKategori !== "all"
                                                        ? "Produk tidak ditemukan"
                                                        : "Katalog produk masih kosong"}
                                                </p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredItems.map((d) => (
                                        <TableRow key={d.id} className="hover:bg-muted/30">
                                            <TableCell>
                                                <p className="font-medium text-sm text-foreground">{d.nama}</p>
                                                {d.deskripsi && (
                                                    <p className="text-xs text-muted-foreground line-clamp-1">{d.deskripsi}</p>
                                                )}
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell">
                                                {d.kategori ? (
                                                    <Badge variant="outline" className="text-xs font-medium">
                                                        {d.kategori.nama}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-sm tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                                                {formatRupiah(d.harga)}
                                            </TableCell>
                                            <TableCell className="text-center tabular-nums">
                                                <span
                                                    className={`font-semibold text-sm ${
                                                        d.stok <= 0
                                                            ? "text-destructive"
                                                            : d.stok <= 5
                                                            ? "text-amber-600 dark:text-amber-400"
                                                            : "text-foreground"
                                                    }`}
                                                >
                                                    {d.stok}
                                                </span>
                                                <span className="text-xs text-muted-foreground ml-1 lowercase">{d.satuan}</span>
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell">
                                                {d.stok > 5 ? (
                                                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800">
                                                        Tersedia
                                                    </Badge>
                                                ) : d.stok > 0 ? (
                                                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800">
                                                        Menipis
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800">
                                                        Habis
                                                    </Badge>
                                                )}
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

"use client";

import { useState, useEffect, useMemo } from "react";
import { upsertMitra, deleteMitra } from "@/actions/data";
import { exportToExcel } from "@/lib/export";
import type { Mitra } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Download, Trash2, Pencil, FileText, Search, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export function MitraClient({ data: initialData }: { data: Mitra[] }) {
    const supabase = useMemo(() => createClient(), []);
    const [items, setItems] = useState<Mitra[]>(initialData);
    const [prevInitial, setPrevInitial] = useState(initialData);
    if (initialData !== prevInitial) {
        setPrevInitial(initialData);
        setItems(initialData);
    }
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Mitra | null>(null);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [filterKategori, setFilterKategori] = useState("all");

    useEffect(() => {
        const channel = supabase
            .channel("realtime:mitra")
            .on("postgres_changes", { event: "*", schema: "public", table: "mitra" }, (payload) => {
                if (payload.eventType === "INSERT") {
                    const row = payload.new as Mitra;
                    setItems((prev) => (prev.some((m) => m.id === row.id) ? prev : [row, ...prev]));
                } else if (payload.eventType === "UPDATE") {
                    const row = payload.new as Mitra;
                    setItems((prev) => prev.map((m) => (m.id === row.id ? row : m)));
                } else if (payload.eventType === "DELETE") {
                    setItems((prev) => prev.filter((m) => m.id !== payload.old.id));
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase]);

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((d) => {
            const matchSearch =
                !q ||
                d.nama.toLowerCase().includes(q) ||
                (d.kontak_wa || "").toLowerCase().includes(q) ||
                (d.email || "").toLowerCase().includes(q) ||
                (d.alamat || "").toLowerCase().includes(q);
            const matchKat = filterKategori === "all" || d.kategori === filterKategori;
            return matchSearch && matchKat;
        });
    }, [items, search, filterKategori]);

    async function handleSubmit(formData: FormData) {
        if (saving) return;
        setSaving(true);
        if (editing) formData.set("id", editing.id);

        const result = await upsertMitra(formData);
        setSaving(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        if (result.data) {
            const saved = result.data as Mitra;
            setItems((prev) => {
                if (editing) return prev.map((m) => (m.id === saved.id ? saved : m));
                if (prev.some((m) => m.id === saved.id)) return prev;
                return [...prev, saved].sort((a, b) => a.nama.localeCompare(b.nama));
            });
        }

        toast.success(editing ? "Data mitra diperbarui" : "Mitra ditambahkan");
        setOpen(false);
        setEditing(null);
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus mitra ini? Transaksi B2B terkait mungkin terpengaruh.")) return;
        const snapshot = items;
        setItems((prev) => prev.filter((m) => m.id !== id));

        const result = await deleteMitra(id);
        if (result.error) {
            setItems(snapshot);
            toast.error(result.error);
        } else {
            toast.success("Mitra dihapus");
        }
    }

    function handleExport() {
        const exportData = filteredItems.map((d) => ({
            Nama: d.nama,
            Kategori: d.kategori || "-",
            Email: d.email || "-",
            "Tanggal Lahir": d.tanggal_lahir || "-",
            "Sosial Media": d.sosial_media || "-",
            "Kontak WA": d.kontak_wa || "-",
            Alamat: d.alamat || "-",
        }));
        exportToExcel(exportData, `mitra_${new Date().toISOString().slice(0, 10)}`);
        toast.success("File Excel berhasil diunduh");
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Mitra & Agen</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        {items.length} mitra terdaftar (Reseller, Agen, Maklon)
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <Button variant="outline" size="sm" onClick={handleExport} className="flex-1 sm:flex-initial">
                        <Download className="mr-2 h-4 w-4" /> Export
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
                                <Plus className="mr-2 h-4 w-4" /> Mitra Baru
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{editing ? "Edit" : "Tambah"} Mitra</DialogTitle>
                            </DialogHeader>
                            <form key={editing?.id || "new"} action={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label>Nama Lengkap / Toko</Label>
                                    <Input name="nama" defaultValue={editing?.nama} placeholder="Nama mitra/toko" required />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Email</Label>
                                        <Input name="email" type="email" defaultValue={editing?.email || ""} placeholder="Email aktif" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Tanggal Lahir</Label>
                                        <Input name="tanggal_lahir" type="date" defaultValue={editing?.tanggal_lahir || ""} />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Kategori</Label>
                                        <Select name="kategori" defaultValue={editing?.kategori || "Reseller"}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih Kategori" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Reseller">Reseller</SelectItem>
                                                <SelectItem value="Agen">Agen</SelectItem>
                                                <SelectItem value="Maklon">Maklon</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Kontak WA</Label>
                                        <Input name="kontak_wa" defaultValue={editing?.kontak_wa || ""} placeholder="0812..." />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Sosial Media</Label>
                                        <Input name="sosial_media" defaultValue={editing?.sosial_media || ""} placeholder="@instagram / TikTok" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Alamat Pengiriman</Label>
                                        <Input name="alamat" defaultValue={editing?.alamat || ""} placeholder="Alamat lengkap" />
                                    </div>
                                </div>
                                <Button type="submit" className="w-full" disabled={saving}>
                                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {editing ? "Simpan Perubahan" : "Simpan Mitra"}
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
                        placeholder="Cari nama mitra, nomor WA, email, atau alamat..."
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
                    <SelectTrigger className="w-full sm:w-44 bg-card">
                        <SelectValue placeholder="Semua Kategori" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Semua Kategori</SelectItem>
                        <SelectItem value="Reseller">Reseller</SelectItem>
                        <SelectItem value="Agen">Agen</SelectItem>
                        <SelectItem value="Maklon">Maklon</SelectItem>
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
                                    <TableHead className="min-w-[160px]">Nama Mitra</TableHead>
                                    <TableHead className="hidden sm:table-cell">Kategori</TableHead>
                                    <TableHead>WhatsApp</TableHead>
                                    <TableHead className="hidden md:table-cell">Email</TableHead>
                                    <TableHead className="hidden lg:table-cell">Sosial Media</TableHead>
                                    <TableHead className="hidden lg:table-cell max-w-[200px]">Alamat</TableHead>
                                    <TableHead className="w-[108px] text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredItems.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                                            {search || filterKategori !== "all"
                                                ? "Tidak ada mitra yang cocok"
                                                : "Belum ada data mitra"}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredItems.map((d) => (
                                        <TableRow key={d.id} className="hover:bg-muted/30">
                                            <TableCell>
                                                <Link
                                                    href={`/dashboard/tagihan?mitraId=${d.id}`}
                                                    className="font-semibold text-sm text-foreground hover:text-primary hover:underline underline-offset-4"
                                                >
                                                    {d.nama}
                                                </Link>
                                                <div className="sm:hidden mt-1">
                                                    <Badge variant="outline" className="text-[10px] py-0 h-4">
                                                        {d.kategori}
                                                    </Badge>
                                                </div>
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell">
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        d.kategori === "Maklon"
                                                            ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400"
                                                            : d.kategori === "Agen"
                                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                            : "bg-muted text-foreground"
                                                    }
                                                >
                                                    {d.kategori}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-sm font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                                                {d.kontak_wa || <span className="text-muted-foreground font-normal">-</span>}
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell text-xs text-muted-foreground break-all">
                                                {d.email || "-"}
                                            </TableCell>
                                            <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                                                <span className="line-clamp-1" title={d.sosial_media || ""}>
                                                    {d.sosial_media || "-"}
                                                </span>
                                            </TableCell>
                                            <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                                                <span className="line-clamp-1 max-w-[200px]" title={d.alamat || ""}>
                                                    {d.alamat || "-"}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex gap-1 justify-end">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                                                        asChild
                                                        title="Lihat Tagihan"
                                                    >
                                                        <Link href={`/dashboard/tagihan?mitraId=${d.id}`}>
                                                            <FileText className="h-3.5 w-3.5" />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                                        onClick={() => {
                                                            setEditing(d);
                                                            setOpen(true);
                                                        }}
                                                        title="Edit Mitra"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                        onClick={() => handleDelete(d.id)}
                                                        title="Hapus Mitra"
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

"use client";

import { useState, useMemo } from "react";
import { upsertKaryawan, deleteKaryawan } from "@/actions/data";
import { exportToExcel } from "@/lib/export";
import { formatRupiah } from "@/lib/format";
import type { Karyawan } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Download, Trash2, Pencil, Search, Loader2, X } from "lucide-react";
import { toast } from "sonner";

export function KaryawanClient({ data: initialData }: { data: Karyawan[] }) {
    const [items, setItems] = useState<Karyawan[]>(initialData);
    const [prevInitial, setPrevInitial] = useState(initialData);
    if (initialData !== prevInitial) {
        setPrevInitial(initialData);
        setItems(initialData);
    }
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Karyawan | null>(null);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((d) => {
            const matchSearch =
                !q ||
                d.nama.toLowerCase().includes(q) ||
                (d.posisi || "").toLowerCase().includes(q) ||
                (d.email || "").toLowerCase().includes(q) ||
                (d.telepon || "").toLowerCase().includes(q);
            const matchStatus = filterStatus === "all" || d.status === filterStatus;
            return matchSearch && matchStatus;
        });
    }, [items, search, filterStatus]);

    async function handleSubmit(formData: FormData) {
        if (saving) return;
        setSaving(true);
        if (editing) formData.set("id", editing.id);

        const result = await upsertKaryawan(formData);
        setSaving(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        if (result.data) {
            const saved = result.data as Karyawan;
            setItems((prev) => {
                if (editing) return prev.map((item) => (item.id === saved.id ? saved : item));
                return [...prev, saved].sort((a, b) => a.nama.localeCompare(b.nama));
            });
        }

        toast.success(editing ? "Data karyawan diperbarui" : "Karyawan ditambahkan");
        setOpen(false);
        setEditing(null);
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus karyawan ini? Data penggajiannya juga akan terhapus.")) return;
        const snapshot = items;
        setItems((prev) => prev.filter((item) => item.id !== id));

        const result = await deleteKaryawan(id);
        if (result.error) {
            setItems(snapshot);
            toast.error(result.error);
        } else {
            toast.success("Karyawan dihapus");
        }
    }

    function handleExport() {
        const exportData = filteredItems.map((d) => ({
            Nama: d.nama,
            Email: d.email || "-",
            Telepon: d.telepon || "-",
            Posisi: d.posisi || "-",
            "Gaji Pokok": d.gaji_pokok,
            "Tgl Bergabung": new Date(d.tanggal_bergabung).toLocaleDateString("id-ID"),
            Status: d.status,
        }));
        exportToExcel(exportData, `karyawan_${new Date().toISOString().slice(0, 10)}`);
        toast.success("File Excel berhasil diunduh");
    }

    const aktifCount = items.filter((k) => k.status === "aktif").length;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Karyawan</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        {items.length} total karyawan • {aktifCount} aktif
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
                                <Plus className="mr-2 h-4 w-4" /> Karyawan Baru
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{editing ? "Edit" : "Tambah"} Karyawan</DialogTitle>
                            </DialogHeader>
                            <form key={editing?.id || "new"} action={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label>Nama Lengkap</Label>
                                    <Input name="nama" defaultValue={editing?.nama} placeholder="Nama lengkap karyawan" required />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Email</Label>
                                        <Input type="email" name="email" defaultValue={editing?.email || ""} placeholder="email@domain.com" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Telepon / WA</Label>
                                        <Input name="telepon" defaultValue={editing?.telepon || ""} placeholder="0812..." />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Posisi / Role</Label>
                                        <Select name="posisi" defaultValue={editing?.posisi || "Karyawan"}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih Posisi" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Karyawan">Karyawan</SelectItem>
                                                <SelectItem value="Chief">Chief</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Status</Label>
                                        <Select name="status" defaultValue={editing?.status || "aktif"}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="aktif">Aktif</SelectItem>
                                                <SelectItem value="nonaktif">Nonaktif</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Gaji Pokok (Rp)</Label>
                                        <Input type="number" name="gaji_pokok" defaultValue={editing?.gaji_pokok ?? 0} placeholder="0" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Tgl Bergabung</Label>
                                        <Input
                                            type="date"
                                            name="tanggal_bergabung"
                                            defaultValue={editing?.tanggal_bergabung || new Date().toISOString().slice(0, 10)}
                                            required
                                        />
                                    </div>
                                </div>
                                <Button type="submit" className="w-full" disabled={saving}>
                                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {editing ? "Simpan Perubahan" : "Simpan Karyawan"}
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
                        placeholder="Cari nama, posisi, email, atau nomor telepon..."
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
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-full sm:w-44 bg-card">
                        <SelectValue placeholder="Semua Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Semua Status</SelectItem>
                        <SelectItem value="aktif">Aktif</SelectItem>
                        <SelectItem value="nonaktif">Nonaktif</SelectItem>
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
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Posisi</TableHead>
                                    <TableHead className="hidden sm:table-cell">Kontak</TableHead>
                                    <TableHead className="text-right">Gaji Pokok</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="w-[84px] text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredItems.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                                            {search || filterStatus !== "all"
                                                ? "Tidak ada karyawan yang cocok"
                                                : "Belum ada data karyawan"}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredItems.map((d) => (
                                        <TableRow key={d.id} className="hover:bg-muted/30">
                                            <TableCell className="font-medium text-sm">{d.nama}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{d.posisi || "-"}</TableCell>
                                            <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                                                <div>{d.telepon || "-"}</div>
                                                {d.email && <div className="text-xs opacity-80">{d.email}</div>}
                                            </TableCell>
                                            <TableCell className="text-right text-sm font-medium tabular-nums whitespace-nowrap">
                                                {formatRupiah(d.gaji_pokok)}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        d.status === "aktif"
                                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800 capitalize"
                                                            : "bg-muted text-muted-foreground capitalize"
                                                    }
                                                >
                                                    {d.status}
                                                </Badge>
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

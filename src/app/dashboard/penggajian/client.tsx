"use client";

import { useState, useMemo } from "react";
import { upsertPenggajian, deletePenggajian, bayarGaji } from "@/actions/data";
import { exportToExcel } from "@/lib/export";
import { formatRupiah, MONTHS } from "@/lib/format";
import type { Penggajian, Karyawan } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Download, Trash2, Pencil, CheckCircle2, Search, Loader2, X } from "lucide-react";
import { toast } from "sonner";

export function PenggajianClient({
    data: initialData,
    karyawanList,
}: {
    data: Penggajian[];
    karyawanList: Karyawan[];
}) {
    const [items, setItems] = useState<Penggajian[]>(initialData);
    const [prevInitial, setPrevInitial] = useState(initialData);
    if (initialData !== prevInitial) {
        setPrevInitial(initialData);
        setItems(initialData);
    }
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Penggajian | null>(null);
    const [saving, setSaving] = useState(false);
    const [payingId, setPayingId] = useState<string | null>(null);
    const [selectedKaryawan, setSelectedKaryawan] = useState<string>("");
    const [gajiPokokInput, setGajiPokokInput] = useState<string>("");
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");

    const aktifKaryawan = useMemo(() => karyawanList.filter((k) => k.status === "aktif"), [karyawanList]);
    const currentYear = new Date().getFullYear();

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((d) => {
            const matchSearch =
                !q ||
                (d.karyawan?.nama || "").toLowerCase().includes(q) ||
                MONTHS[d.periode_bulan - 1]?.toLowerCase().includes(q);
            const matchStatus = filterStatus === "all" || d.status === filterStatus;
            return matchSearch && matchStatus;
        });
    }, [items, search, filterStatus]);

    function openCreateDialog() {
        setEditing(null);
        setSelectedKaryawan("");
        setGajiPokokInput("");
        setOpen(true);
    }

    function openEditDialog(row: Penggajian) {
        setEditing(row);
        setSelectedKaryawan(row.karyawan_id);
        setGajiPokokInput(String(row.gaji_pokok));
        setOpen(true);
    }

    function handleSelectKaryawan(id: string) {
        setSelectedKaryawan(id);
        const found = karyawanList.find((k) => k.id === id);
        if (found) setGajiPokokInput(String(found.gaji_pokok));
    }

    async function handleSubmit(formData: FormData) {
        if (saving) return;
        setSaving(true);
        if (editing) formData.set("id", editing.id);

        const result = await upsertPenggajian(formData);
        setSaving(false);

        if (result.error) {
            if (result.error.includes("unique")) {
                toast.error("Slip gaji periode ini untuk karyawan tersebut sudah ada");
            } else {
                toast.error(result.error);
            }
            return;
        }

        if (result.data) {
            const saved = result.data as Penggajian;
            setItems((prev) => {
                if (editing) return prev.map((item) => (item.id === saved.id ? saved : item));
                return [saved, ...prev];
            });
        }

        toast.success(editing ? "Slip gaji diperbarui" : "Slip gaji dibuat");
        setOpen(false);
        setEditing(null);
        setSelectedKaryawan("");
        setGajiPokokInput("");
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus slip gaji ini?")) return;
        const snapshot = items;
        setItems((prev) => prev.filter((item) => item.id !== id));

        const result = await deletePenggajian(id);
        if (result.error) {
            setItems(snapshot);
            toast.error(result.error);
        } else {
            toast.success("Slip gaji dihapus");
        }
    }

    async function handleBayar(id: string) {
        if (!confirm("Tandai telah dibayar? Ini akan otomatis mencatat pengeluaran.")) return;
        setPayingId(id);
        const result = await bayarGaji(id);
        setPayingId(null);

        if (result.error) {
            toast.error(result.error);
        } else {
            if (result.data) {
                const updated = result.data as Penggajian;
                setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
            }
            toast.success("Gaji ditandai sudah dibayar");
        }
    }

    function handleExport() {
        const exportData = filteredItems.map((d) => ({
            Periode: `${MONTHS[d.periode_bulan - 1]} ${d.periode_tahun}`,
            Karyawan: d.karyawan?.nama || "-",
            "Gaji Pokok": d.gaji_pokok,
            Tunjangan: d.tunjangan,
            Bonus: d.bonus,
            Potongan: d.potongan,
            "Total Bersih": d.total_gaji,
            Status: d.status,
            "Tgl Bayar": d.tanggal_bayar ? new Date(d.tanggal_bayar).toLocaleDateString("id-ID") : "-",
        }));
        exportToExcel(exportData, `penggajian_${new Date().toISOString().slice(0, 10)}`);
        toast.success("File Excel berhasil diunduh");
    }

    const pendingCount = items.filter((d) => d.status === "pending").length;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Penggajian</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Kelola slip gaji bulanan • {pendingCount} menunggu pembayaran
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
                                if (!v) {
                                    setEditing(null);
                                    setSelectedKaryawan("");
                                    setGajiPokokInput("");
                                }
                            }
                        }}
                    >
                        <DialogTrigger asChild>
                            <Button size="sm" className="flex-1 sm:flex-initial" onClick={openCreateDialog}>
                                <Plus className="mr-2 h-4 w-4" /> Slip Gaji Baru
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>{editing ? "Edit" : "Buat"} Slip Gaji</DialogTitle>
                            </DialogHeader>
                            <form key={editing?.id || "new"} action={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label>Karyawan</Label>
                                    <Select
                                        name="karyawan_id"
                                        value={selectedKaryawan}
                                        onValueChange={handleSelectKaryawan}
                                        required
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih Karyawan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {aktifKaryawan.map((k) => (
                                                <SelectItem key={k.id} value={k.id}>
                                                    {k.nama}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Bulan</Label>
                                        <Select
                                            name="periode_bulan"
                                            defaultValue={editing ? String(editing.periode_bulan) : String(new Date().getMonth() + 1)}
                                        >
                                            <SelectTrigger>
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
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Tahun</Label>
                                        <Input
                                            type="number"
                                            name="periode_tahun"
                                            defaultValue={editing?.periode_tahun || currentYear}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-3">
                                    <div className="space-y-1.5">
                                        <Label>Gaji Pokok (Rp)</Label>
                                        <Input
                                            type="number"
                                            name="gaji_pokok"
                                            value={gajiPokokInput}
                                            onChange={(e) => setGajiPokokInput(e.target.value)}
                                            className="bg-card"
                                            placeholder="0"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                            <Label>Tunjangan</Label>
                                            <Input
                                                type="number"
                                                name="tunjangan"
                                                defaultValue={editing?.tunjangan ?? 0}
                                                className="bg-card"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label>Bonus</Label>
                                            <Input
                                                type="number"
                                                name="bonus"
                                                defaultValue={editing?.bonus ?? 0}
                                                className="bg-card"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-rose-600 dark:text-rose-400">Potongan / Kasbon</Label>
                                        <Input
                                            type="number"
                                            name="potongan"
                                            defaultValue={editing?.potongan ?? 0}
                                            className="bg-card"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Catatan</Label>
                                    <Textarea
                                        name="catatan"
                                        defaultValue={editing?.catatan || ""}
                                        placeholder="Catatan opsional"
                                        rows={2}
                                    />
                                </div>
                                <Button type="submit" className="w-full" disabled={saving}>
                                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {editing ? "Simpan Perubahan" : "Buat Slip Gaji"}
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
                        placeholder="Cari nama karyawan atau bulan..."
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
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="dibayar">Lunas</SelectItem>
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
                                    <TableHead className="min-w-[110px]">Periode</TableHead>
                                    <TableHead>Karyawan</TableHead>
                                    <TableHead className="text-right hidden sm:table-cell">Gaji Pokok</TableHead>
                                    <TableHead className="text-right hidden md:table-cell">+ Tunj/Bonus</TableHead>
                                    <TableHead className="text-right hidden md:table-cell text-rose-600">- Potongan</TableHead>
                                    <TableHead className="text-right font-semibold">Total Bersih</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="w-[110px] text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredItems.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                                            {search || filterStatus !== "all"
                                                ? "Tidak ada slip gaji yang cocok"
                                                : "Belum ada data penggajian"}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredItems.map((d) => (
                                        <TableRow key={d.id} className="text-sm hover:bg-muted/30">
                                            <TableCell className="font-medium whitespace-nowrap">
                                                <span>{MONTHS[d.periode_bulan - 1]}</span>
                                                <span className="text-xs text-muted-foreground ml-1">{d.periode_tahun}</span>
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-medium text-foreground">{d.karyawan?.nama}</span>
                                            </TableCell>
                                            <TableCell className="text-right hidden sm:table-cell tabular-nums text-muted-foreground">
                                                {formatRupiah(d.gaji_pokok)}
                                            </TableCell>
                                            <TableCell className="text-right hidden md:table-cell tabular-nums text-emerald-700 dark:text-emerald-400">
                                                +{formatRupiah(d.tunjangan + d.bonus)}
                                            </TableCell>
                                            <TableCell className="text-right hidden md:table-cell tabular-nums text-rose-600 dark:text-rose-400">
                                                -{formatRupiah(d.potongan)}
                                            </TableCell>
                                            <TableCell className="text-right font-bold tabular-nums text-foreground whitespace-nowrap">
                                                {formatRupiah(d.total_gaji)}
                                            </TableCell>
                                            <TableCell>
                                                {d.status === "dibayar" ? (
                                                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800">
                                                        Lunas
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800">
                                                        Pending
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex gap-1 justify-end">
                                                    {d.status === "pending" && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400"
                                                            onClick={() => handleBayar(d.id)}
                                                            disabled={payingId === d.id}
                                                            title="Tandai Dibayar"
                                                        >
                                                            {payingId === d.id ? (
                                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                            ) : (
                                                                <CheckCircle2 className="h-4 w-4" />
                                                            )}
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                                        onClick={() => openEditDialog(d)}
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

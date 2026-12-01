"use client";

import { useState } from "react";
import { upsertKategori, deleteKategori } from "@/actions/data";
import type { Kategori } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2, Pencil, ListFilter, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

export function KategoriProdukClient({ data: initialData }: { data: Kategori[] }) {
    const [items, setItems] = useState<Kategori[]>(initialData);
    const [prevInitial, setPrevInitial] = useState(initialData);
    if (initialData !== prevInitial) {
        setPrevInitial(initialData);
        setItems(initialData);
    }
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Kategori | null>(null);
    const [saving, setSaving] = useState(false);

    async function handleSubmit(formData: FormData) {
        if (saving) return;
        setSaving(true);
        formData.set("tipe", "produk");
        if (editing) formData.set("id", editing.id);

        const result = await upsertKategori(formData);
        setSaving(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        if (result.data) {
            const saved = result.data as Kategori;
            setItems((prev) => {
                if (editing) return prev.map((item) => (item.id === saved.id ? saved : item));
                return [...prev, saved].sort((a, b) => a.nama.localeCompare(b.nama));
            });
        }

        toast.success(editing ? "Kategori diperbarui" : "Kategori ditambahkan");
        setOpen(false);
        setEditing(null);
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus kategori ini?")) return;
        const snapshot = items;
        setItems((prev) => prev.filter((item) => item.id !== id));

        const result = await deleteKategori(id);
        if (result.error) {
            setItems(snapshot);
            toast.error(result.error);
        } else {
            toast.success("Kategori dihapus");
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="icon" className="h-9 w-9" asChild>
                        <Link href="/dashboard/produk">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Kategori Produk</h1>
                        <p className="text-sm text-muted-foreground">Kelola pengelompokan katalog produk</p>
                    </div>
                </div>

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
                        <Button size="sm">
                            <Plus className="mr-2 h-4 w-4" /> Tambah Kategori
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editing ? "Edit" : "Tambah"} Kategori Produk</DialogTitle>
                        </DialogHeader>
                        <form key={editing?.id || "new"} action={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label>Nama Kategori</Label>
                                <Input
                                    name="nama"
                                    defaultValue={editing?.nama}
                                    placeholder="Contoh: Herbal, Madu, Minuman"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Deskripsi</Label>
                                <Textarea
                                    name="deskripsi"
                                    defaultValue={editing?.deskripsi || ""}
                                    placeholder="Opsional"
                                    rows={2}
                                />
                            </div>
                            <Button type="submit" className="w-full" disabled={saving}>
                                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {editing ? "Simpan Perubahan" : "Simpan Kategori"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <Card className="border border-border shadow-none overflow-hidden">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/50 hover:bg-muted/50">
                                <TableHead>Nama Kategori</TableHead>
                                <TableHead>Deskripsi</TableHead>
                                <TableHead className="w-[84px] text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-10 text-muted-foreground">
                                        <div className="flex flex-col items-center justify-center space-y-2.5">
                                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
                                                <ListFilter className="h-5 w-5 text-muted-foreground" />
                                            </div>
                                            <p className="text-sm">Belum ada kategori produk</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                items.map((d) => (
                                    <TableRow key={d.id} className="hover:bg-muted/30">
                                        <TableCell className="font-medium text-sm">{d.nama}</TableCell>
                                        <TableCell className="text-sm text-muted-foreground">{d.deskripsi || "-"}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex gap-1 justify-end">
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
                </CardContent>
            </Card>
        </div>
    );
}

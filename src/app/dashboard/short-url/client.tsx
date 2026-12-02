"use client";

import { useState, useMemo, useSyncExternalStore } from "react";
import { upsertShortUrl, toggleShortUrlStatus, deleteShortUrl } from "@/actions/short-url";
import { formatDateShort } from "@/lib/format";
import type { ShortUrl } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Plus,
    Link2,
    Copy,
    Check,
    ExternalLink,
    Pencil,
    Trash2,
    Search,
    Loader2,
    X,
    Shuffle,
    MousePointerClick,
    CheckCircle2,
    Power,
} from "lucide-react";
import { toast } from "sonner";

function randomSlug(len = 6) {
    const chars = "abcdefghjkmnpqrstuvwxyz23456789";
    let out = "";
    for (let i = 0; i < len; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
}

function toDatetimeLocal(iso: string | null): string {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isExpired(item: ShortUrl): boolean {
    if (!item.expires_at) return false;
    return new Date(item.expires_at).getTime() <= Date.now();
}

export function ShortUrlClient({ data: initialData }: { data: ShortUrl[] }) {
    const [items, setItems] = useState<ShortUrl[]>(initialData);
    const [prevInitial, setPrevInitial] = useState(initialData);
    if (initialData !== prevInitial) {
        setPrevInitial(initialData);
        setItems(initialData);
    }

    const origin = useSyncExternalStore(
        () => () => {},
        () => window.location.origin,
        () => ""
    );

    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<ShortUrl | null>(null);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Controlled form fields for live preview & quick presets
    const [originalUrl, setOriginalUrl] = useState("");
    const [code, setCode] = useState("");
    const [title, setTitle] = useState("");
    const [expiresAt, setExpiresAt] = useState("");

    function openCreateDialog() {
        setEditing(null);
        setOriginalUrl("");
        setCode("");
        setTitle("");
        setExpiresAt("");
        setOpen(true);
    }

    function openEditDialog(item: ShortUrl) {
        setEditing(item);
        setOriginalUrl(item.original_url);
        setCode(item.code);
        setTitle(item.title || "");
        setExpiresAt(toDatetimeLocal(item.expires_at));
        setOpen(true);
    }

    const stats = useMemo(() => {
        const total = items.length;
        const active = items.filter((i) => i.is_active && !isExpired(i)).length;
        const totalClicks = items.reduce((sum, i) => sum + (i.clicks || 0), 0);
        return { total, active, totalClicks };
    }, [items]);

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((item) => {
            const matchSearch =
                !q ||
                item.code.toLowerCase().includes(q) ||
                item.original_url.toLowerCase().includes(q) ||
                (item.title || "").toLowerCase().includes(q);

            const expired = isExpired(item);
            const matchStatus =
                filterStatus === "all" ||
                (filterStatus === "active" && item.is_active && !expired) ||
                (filterStatus === "inactive" && !item.is_active) ||
                (filterStatus === "expired" && expired);

            return matchSearch && matchStatus;
        });
    }, [items, search, filterStatus]);

    function getShortLink(slug: string) {
        return origin ? `${origin}/s/${slug}` : `/s/${slug}`;
    }

    async function handleCopy(item: ShortUrl) {
        const link = getShortLink(item.code);
        try {
            await navigator.clipboard.writeText(link);
            setCopiedId(item.id);
            toast.success("Short URL disalin ke clipboard");
            setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
        } catch {
            toast.error("Gagal menyalin link");
        }
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (saving) return;
        setSaving(true);

        const formData = new FormData();
        if (editing) formData.set("id", editing.id);
        formData.set("original_url", originalUrl);
        formData.set("code", code);
        formData.set("title", title);
        formData.set("expires_at", expiresAt);
        formData.set("is_active", editing ? String(editing.is_active) : "true");

        const result = await upsertShortUrl(formData);
        setSaving(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        if (result.data) {
            const saved = result.data as ShortUrl;
            setItems((prev) => {
                if (editing) return prev.map((i) => (i.id === saved.id ? saved : i));
                return [saved, ...prev];
            });
        }

        toast.success(editing ? "Short URL diperbarui" : "Short URL berhasil dibuat");
        setOpen(false);
        setEditing(null);
    }

    async function handleToggle(item: ShortUrl) {
        const nextActive = !item.is_active;
        setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_active: nextActive } : i)));

        const result = await toggleShortUrlStatus(item.id, nextActive);
        if (result.error) {
            setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
            toast.error(result.error);
        } else {
            toast.success(nextActive ? "Link diaktifkan" : "Link dinonaktifkan");
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Hapus Short URL ini? Link yang sudah dibagikan tidak akan bisa diakses lagi.")) return;
        const snapshot = items;
        setItems((prev) => prev.filter((i) => i.id !== id));

        const result = await deleteShortUrl(id);
        if (result.error) {
            setItems(snapshot);
            toast.error(result.error);
        } else {
            toast.success("Short URL dihapus");
        }
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Short URL</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Buat dan kelola tautan pendek untuk promo, katalog, maupun formulir pendaftaran mitra
                    </p>
                </div>

                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" onClick={openCreateDialog}>
                            <Plus className="mr-2 h-4 w-4" />
                            Buat Short URL
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>{editing ? "Edit Short URL" : "Buat Short URL Baru"}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="title">Judul / Label (Opsional)</Label>
                                <Input
                                    id="title"
                                    placeholder="Contoh: Form Pendaftaran Mitra"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="original_url">URL Tujuan *</Label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOriginalUrl("/form-mitra");
                                            if (!title) setTitle("Form Pendaftaran Mitra");
                                            if (!code) setCode("daftar-mitra");
                                        }}
                                        className="text-xs text-primary hover:underline font-medium"
                                    >
                                        + Pakai /form-mitra
                                    </button>
                                </div>
                                <Input
                                    id="original_url"
                                    placeholder="https://example.com/... atau /form-mitra"
                                    value={originalUrl}
                                    onChange={(e) => setOriginalUrl(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="code">Custom Slug (Kosongkan untuk otomatis)</Label>
                                <div className="flex gap-2">
                                    <Input
                                        id="code"
                                        placeholder="misal: promo-herbal"
                                        value={code}
                                        onChange={(e) => setCode(e.target.value.replace(/\s+/g, "-"))}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        title="Generate slug acak"
                                        onClick={() => setCode(randomSlug(6))}
                                    >
                                        <Shuffle className="h-4 w-4" />
                                    </Button>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Preview:{" "}
                                    <span className="font-mono text-foreground">
                                        {getShortLink(code.trim() || "xxxxxx")}
                                    </span>
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="expires_at">Kedaluwarsa (Opsional)</Label>
                                <Input
                                    id="expires_at"
                                    type="datetime-local"
                                    value={expiresAt}
                                    onChange={(e) => setExpiresAt(e.target.value)}
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setOpen(false)}
                                    disabled={saving}
                                >
                                    Batal
                                </Button>
                                <Button type="submit" disabled={saving}>
                                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {editing ? "Simpan Perubahan" : "Buat Link"}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {/* KPI Summary */}
            <div className="grid gap-4 sm:grid-cols-3">
                <Card className="border border-border shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Total Link
                        </CardTitle>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400">
                            <Link2 className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tracking-tight tabular-nums">{stats.total}</p>
                        <p className="text-xs text-muted-foreground mt-1">Tautan terdaftar</p>
                    </CardContent>
                </Card>

                <Card className="border border-border shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Link Aktif
                        </CardTitle>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tracking-tight tabular-nums">{stats.active}</p>
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 font-medium">
                            Siap diakses publik
                        </p>
                    </CardContent>
                </Card>

                <Card className="border border-border shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Total Klik
                        </CardTitle>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                            <MousePointerClick className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tracking-tight tabular-nums">
                            {stats.totalClicks.toLocaleString("id-ID")}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Akumulasi kunjungan</p>
                    </CardContent>
                </Card>
            </div>

            {/* Filter Bar */}
            <Card className="border border-border shadow-none">
                <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cari slug, judul, atau URL tujuan..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 pr-8"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                        <Select value={filterStatus} onValueChange={setFilterStatus}>
                            <SelectTrigger className="w-full sm:w-44">
                                <SelectValue placeholder="Filter status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Status</SelectItem>
                                <SelectItem value="active">Aktif</SelectItem>
                                <SelectItem value="inactive">Nonaktif</SelectItem>
                                <SelectItem value="expired">Kedaluwarsa</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Table */}
            <Card className="border border-border shadow-none overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Short URL</TableHead>
                                <TableHead>Tujuan &amp; Label</TableHead>
                                <TableHead className="text-right">Klik</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Dibuat</TableHead>
                                <TableHead className="text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredItems.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                        {items.length === 0
                                            ? "Belum ada Short URL. Klik \"Buat Short URL\" untuk mulai."
                                            : "Tidak ada Short URL yang cocok dengan filter."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredItems.map((item) => {
                                    const expired = isExpired(item);
                                    const shortPath = `/s/${item.code}`;
                                    return (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-mono text-sm">
                                                <div className="flex items-center gap-2">
                                                    <a
                                                        href={shortPath}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="font-semibold text-primary hover:underline"
                                                    >
                                                        {shortPath}
                                                    </a>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7"
                                                        title="Salin Short URL"
                                                        onClick={() => handleCopy(item)}
                                                    >
                                                        {copiedId === item.id ? (
                                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </TableCell>
                                            <TableCell className="max-w-xs">
                                                {item.title && (
                                                    <p className="font-medium text-foreground truncate">{item.title}</p>
                                                )}
                                                <p className="text-xs text-muted-foreground truncate" title={item.original_url}>
                                                    {item.original_url}
                                                </p>
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums font-semibold">
                                                {(item.clicks || 0).toLocaleString("id-ID")}
                                            </TableCell>
                                            <TableCell>
                                                {expired ? (
                                                    <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400">
                                                        Kedaluwarsa
                                                    </Badge>
                                                ) : item.is_active ? (
                                                    <Badge variant="outline" className="text-emerald-700 border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                        Aktif
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary">Nonaktif</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                                                {formatDateShort(item.created_at)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        title="Buka link"
                                                        asChild
                                                    >
                                                        <a href={shortPath} target="_blank" rel="noopener noreferrer">
                                                            <ExternalLink className="h-4 w-4" />
                                                        </a>
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        title={item.is_active ? "Nonaktifkan" : "Aktifkan"}
                                                        onClick={() => handleToggle(item)}
                                                    >
                                                        <Power
                                                            className={`h-4 w-4 ${
                                                                item.is_active ? "text-emerald-600" : "text-muted-foreground"
                                                            }`}
                                                        />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        title="Edit"
                                                        onClick={() => openEditDialog(item)}
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-destructive hover:text-destructive"
                                                        title="Hapus"
                                                        onClick={() => handleDelete(item.id)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </Card>
        </div>
    );
}

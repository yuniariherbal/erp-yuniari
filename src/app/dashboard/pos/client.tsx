"use client";

import { useState, useMemo } from "react";
import { createTransaksi, upsertProduk } from "@/actions/data";
import { formatRupiah, METODE_PEMBAYARAN } from "@/lib/format";
import type { Produk, CartItem, Kategori } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Minus, Search, ShoppingCart, Trash2, Receipt, Package, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export function PosClient({
    produkList: initialProduk,
    kategoriList,
}: {
    produkList: Produk[];
    kategoriList: Kategori[];
}) {
    const [produkList, setProdukList] = useState<Produk[]>(initialProduk);
    const [prevInitial, setPrevInitial] = useState(initialProduk);
    if (initialProduk !== prevInitial) {
        setPrevInitial(initialProduk);
        setProdukList(initialProduk);
    }
    const [search, setSearch] = useState("");
    const [cart, setCart] = useState<CartItem[]>([]);
    const [diskonType, setDiskonType] = useState<"nominal" | "persen">("nominal");
    const [diskonValue, setDiskonValue] = useState(0);
    const [metodePembayaran, setMetodePembayaran] = useState("Cash");
    const [catatan, setCatatan] = useState("");
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [isQuickAdding, setIsQuickAdding] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successTrx, setSuccessTrx] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("all");

    const filteredProduk = useMemo(() => {
        const q = search.trim().toLowerCase();
        return produkList.filter((p) => {
            const matchesSearch =
                !q ||
                p.nama.toLowerCase().includes(q) ||
                (p.deskripsi && p.deskripsi.toLowerCase().includes(q));
            const matchesCategory = selectedCategory === "all" || p.kategori_id === selectedCategory;
            return matchesSearch && matchesCategory;
        });
    }, [produkList, search, selectedCategory]);

    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const diskonNominal = diskonType === "nominal" ? diskonValue : (subtotal * diskonValue) / 100;
    const total = Math.max(0, subtotal - diskonNominal);

    function addToCart(produk: Produk) {
        if (produk.stok <= 0) {
            toast.error("Stok habis!");
            return;
        }

        setCart((prev) => {
            const existing = prev.find((item) => item.produk_id === produk.id);
            if (existing) {
                if (existing.jumlah >= produk.stok) {
                    toast.error("Melebihi stok yang tersedia");
                    return prev;
                }
                return prev.map((item) =>
                    item.produk_id === produk.id
                        ? { ...item, jumlah: item.jumlah + 1, subtotal: (item.jumlah + 1) * item.harga }
                        : item
                );
            }
            return [
                ...prev,
                { produk_id: produk.id, nama: produk.nama, harga: produk.harga, jumlah: 1, subtotal: produk.harga },
            ];
        });
    }

    function updateQuantity(id: string, delta: number) {
        setCart((prev) =>
            prev
                .map((item) => {
                    if (item.produk_id !== id) return item;
                    const newQty = item.jumlah + delta;
                    if (newQty <= 0) return { ...item, jumlah: 0 };

                    const p = produkList.find((x) => x.id === id);
                    if (p && newQty > p.stok) {
                        toast.error("Melebihi stok yang tersedia");
                        return item;
                    }
                    return { ...item, jumlah: newQty, subtotal: newQty * item.harga };
                })
                .filter((item) => item.jumlah > 0)
        );
    }

    function clearCart() {
        if (confirm("Kosongkan keranjang?")) {
            setCart([]);
            setDiskonValue(0);
        }
    }

    async function handleQuickAddProduk(formData: FormData) {
        if (isQuickAdding) return;
        setIsQuickAdding(true);
        const res = await upsertProduk(formData);
        setIsQuickAdding(false);

        if (res.error) {
            toast.error(res.error);
            return;
        }
        if (res.data) {
            setProdukList((prev) => [...prev, res.data as Produk].sort((a, b) => a.nama.localeCompare(b.nama)));
        }
        toast.success("Produk ditambahkan ke katalog");
        setIsQuickAddOpen(false);
    }

    async function handleCheckout() {
        if (cart.length === 0 || isSubmitting) return;
        setIsSubmitting(true);

        const purchasedMap = new Map(cart.map((c) => [c.produk_id, c.jumlah]));
        const payload = cart.map((c) => ({
            produk_id: c.produk_id,
            nama_produk: c.nama,
            harga: c.harga,
            jumlah: c.jumlah,
            subtotal: c.subtotal,
        }));

        const result = await createTransaksi(
            payload,
            diskonNominal,
            diskonType === "persen" ? diskonValue : 0,
            metodePembayaran,
            catatan
        );
        setIsSubmitting(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        // Immediately reflect decremented stock in UI
        setProdukList((prev) =>
            prev.map((p) => {
                const qty = purchasedMap.get(p.id);
                return qty ? { ...p, stok: Math.max(0, p.stok - qty) } : p;
            })
        );

        toast.success("Transaksi berhasil dicatat");
        setSuccessTrx(result.nomor || "TRX-OK");
        setCart([]);
        setDiskonValue(0);
        setCatatan("");
    }

    function resetNewTransaction() {
        setSuccessTrx("");
        setIsCheckoutOpen(false);
    }

    return (
        <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-110px)] gap-5">
            {/* KIRI - Katalog Produk */}
            <div className="flex-1 flex flex-col min-h-0 bg-card rounded-xl border border-border overflow-hidden">
                <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                    <h2 className="font-semibold text-base flex items-center gap-2">
                        <Package className="h-4 w-4 text-primary" /> Katalog Kasir
                    </h2>
                    <div className="flex gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:w-64">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cari produk..."
                                className="pl-9 bg-background h-9"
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
                        <Dialog open={isQuickAddOpen} onOpenChange={(v) => !isQuickAdding && setIsQuickAddOpen(v)}>
                            <DialogTrigger asChild>
                                <Button size="icon" variant="outline" className="h-9 w-9 shrink-0" title="Tambah Produk Cepat">
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Tambah Produk Cepat</DialogTitle>
                                </DialogHeader>
                                <form action={handleQuickAddProduk} className="space-y-4">
                                    <div className="space-y-1.5">
                                        <Label>Nama Barang / Jasa</Label>
                                        <Input name="nama" placeholder="Contoh: Madu Herbal 500ml" required />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <Label>Harga Jual (Rp)</Label>
                                            <Input type="number" name="harga" placeholder="0" required />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label>Satuan</Label>
                                            <Input name="satuan" defaultValue="pcs" placeholder="pcs, botol" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <Label>Stok Awal</Label>
                                            <Input type="number" name="stok" defaultValue={10} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label>Kategori</Label>
                                            <Select name="kategori_id" defaultValue="none">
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
                                    <Button type="submit" className="w-full" disabled={isQuickAdding}>
                                        {isQuickAdding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Simpan ke Katalog
                                    </Button>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                {/* Category pills */}
                <div className="px-4 py-2.5 border-b border-border flex gap-1.5 overflow-x-auto no-scrollbar bg-muted/30">
                    <Button
                        variant={selectedCategory === "all" ? "default" : "outline"}
                        size="sm"
                        className="rounded-full h-7 px-3 text-xs shrink-0"
                        onClick={() => setSelectedCategory("all")}
                    >
                        Semua ({produkList.length})
                    </Button>
                    {kategoriList.map((cat) => (
                        <Button
                            key={cat.id}
                            variant={selectedCategory === cat.id ? "default" : "outline"}
                            size="sm"
                            className="rounded-full h-7 px-3 text-xs shrink-0"
                            onClick={() => setSelectedCategory(cat.id)}
                        >
                            {cat.nama}
                        </Button>
                    ))}
                </div>

                {/* Product Grid */}
                <div className="flex-1 overflow-y-auto p-4">
                    {produkList.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full py-12 text-muted-foreground space-y-3">
                            <Package className="h-10 w-10 opacity-30" />
                            <p className="text-sm">Belum ada produk untuk POS.</p>
                            <Button variant="outline" size="sm" onClick={() => setIsQuickAddOpen(true)}>
                                <Plus className="mr-2 h-4 w-4" /> Tambah Produk Cepat
                            </Button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 pb-6">
                            {filteredProduk.map((p) => {
                                const inCart = cart.find((c) => c.produk_id === p.id);
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => addToCart(p)}
                                        disabled={p.stok <= 0}
                                        className={`text-left flex flex-col justify-between relative overflow-hidden group border rounded-xl bg-card transition-all focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed min-h-[124px] ${
                                            inCart
                                                ? "border-primary ring-1 ring-primary/30 bg-accent/30"
                                                : "border-border hover:border-primary/50 hover:bg-muted/30"
                                        }`}
                                    >
                                        <div className="p-3.5 w-full">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="font-medium text-sm leading-snug line-clamp-2 text-foreground">
                                                    {p.nama}
                                                </h3>
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[10px] px-1.5 h-4 shrink-0 tabular-nums ${
                                                        p.stok > 5
                                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                            : p.stok > 0
                                                            ? "bg-amber-50 text-amber-700 border-amber-200"
                                                            : "bg-rose-50 text-rose-700 border-rose-200"
                                                    }`}
                                                >
                                                    {p.stok > 0 ? p.stok : "Habis"}
                                                </Badge>
                                            </div>
                                            {p.kategori && (
                                                <span className="inline-block mt-1.5 text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                                                    {p.kategori.nama}
                                                </span>
                                            )}
                                        </div>
                                        <div className="px-3.5 py-2 border-t border-border bg-muted/30 w-full flex justify-between items-center">
                                            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm tabular-nums">
                                                {formatRupiah(p.harga)}
                                            </span>
                                            {inCart ? (
                                                <Badge className="h-5 px-1.5 text-[10px] tabular-nums">{inCart.jumlah}x</Badge>
                                            ) : (
                                                <Plus className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                            {filteredProduk.length === 0 && (
                                <div className="col-span-full py-12 text-center text-sm text-muted-foreground">
                                    Produk &quot;{search}&quot; tidak ditemukan
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* KANAN - Keranjang */}
            <div className="w-full lg:w-[380px] flex flex-col min-h-0 bg-card rounded-xl border border-border overflow-hidden">
                <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
                    <h2 className="font-semibold text-base flex items-center gap-2">
                        <ShoppingCart className="h-4 w-4 text-primary" />
                        Pesanan
                        {cart.length > 0 && (
                            <Badge variant="secondary" className="rounded-full px-2 h-5 text-xs tabular-nums">
                                {cart.reduce((s, i) => s + i.jumlah, 0)} item
                            </Badge>
                        )}
                    </h2>
                    {cart.length > 0 && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={clearCart}
                            title="Kosongkan keranjang"
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    {cart.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full py-12 text-muted-foreground">
                            <ShoppingCart className="h-12 w-12 opacity-25 mb-3" />
                            <p className="text-sm font-medium">Keranjang kosong</p>
                            <p className="text-xs mt-0.5">Klik produk di katalog untuk menambahkan</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border">
                            {cart.map((item) => (
                                <div key={item.produk_id} className="py-3 first:pt-0 flex gap-3 justify-between items-center">
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm truncate">{item.nama}</p>
                                        <p className="text-muted-foreground text-xs tabular-nums">{formatRupiah(item.harga)}</p>
                                    </div>

                                    <div className="flex items-center gap-1.5 bg-muted rounded-lg p-1 border border-border">
                                        <button
                                            type="button"
                                            className="h-6 w-6 rounded hover:bg-card flex items-center justify-center transition-colors"
                                            onClick={() => updateQuantity(item.produk_id, -1)}
                                        >
                                            <Minus className="h-3 w-3" />
                                        </button>
                                        <span className="w-6 text-center text-xs font-semibold tabular-nums">{item.jumlah}</span>
                                        <button
                                            type="button"
                                            className="h-6 w-6 rounded hover:bg-card flex items-center justify-center transition-colors"
                                            onClick={() => updateQuantity(item.produk_id, 1)}
                                        >
                                            <Plus className="h-3 w-3" />
                                        </button>
                                    </div>

                                    <div className="w-[82px] text-right">
                                        <p className="font-semibold text-sm tabular-nums">{formatRupiah(item.subtotal)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-border bg-muted/30 space-y-3">
                    <div className="space-y-1.5 text-sm">
                        <div className="flex justify-between text-muted-foreground">
                            <span>Subtotal</span>
                            <span className="tabular-nums">{formatRupiah(subtotal)}</span>
                        </div>
                        {diskonNominal > 0 && (
                            <div className="flex justify-between text-rose-600">
                                <span>Diskon {diskonType === "persen" && `(${diskonValue}%)`}</span>
                                <span className="tabular-nums">-{formatRupiah(diskonNominal)}</span>
                            </div>
                        )}
                        <div className="flex justify-between font-bold text-base pt-2 border-t border-dashed border-border">
                            <span>Total</span>
                            <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                                {formatRupiah(total)}
                            </span>
                        </div>
                    </div>

                    <Button
                        className="w-full h-11 font-semibold"
                        disabled={cart.length === 0}
                        onClick={() => setIsCheckoutOpen(true)}
                    >
                        Bayar {cart.length > 0 ? formatRupiah(total) : ""}
                    </Button>
                </div>
            </div>

            {/* Checkout Modal */}
            <Dialog open={isCheckoutOpen} onOpenChange={(v) => !isSubmitting && setIsCheckoutOpen(v)}>
                <DialogContent className="sm:max-w-md">
                    {!successTrx ? (
                        <>
                            <DialogHeader>
                                <DialogTitle className="text-center">Selesaikan Pembayaran</DialogTitle>
                            </DialogHeader>

                            <div className="bg-muted/50 rounded-xl p-5 flex flex-col items-center justify-center border border-border">
                                <span className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                                    Total Tagihan
                                </span>
                                <span className="text-3xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                                    {formatRupiah(total)}
                                </span>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label>Diskon</Label>
                                    <div className="flex gap-2">
                                        <Select value={diskonType} onValueChange={(val: "nominal" | "persen") => setDiskonType(val)}>
                                            <SelectTrigger className="w-20">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="nominal">Rp</SelectItem>
                                                <SelectItem value="persen">%</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Input
                                            type="number"
                                            value={diskonValue}
                                            onChange={(e) => setDiskonValue(Number(e.target.value) || 0)}
                                            placeholder="0"
                                            className="flex-1"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Metode Pembayaran</Label>
                                    <Select value={metodePembayaran} onValueChange={setMetodePembayaran}>
                                        <SelectTrigger>
                                            <SelectValue />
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

                                <div className="space-y-1.5">
                                    <Label>Catatan Transaksi</Label>
                                    <Input
                                        value={catatan}
                                        onChange={(e) => setCatatan(e.target.value)}
                                        placeholder="Opsional (misal: nama pelanggan)"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <Button variant="outline" onClick={() => setIsCheckoutOpen(false)} disabled={isSubmitting}>
                                    Batal
                                </Button>
                                <Button onClick={handleCheckout} disabled={isSubmitting}>
                                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Selesaikan
                                </Button>
                            </div>
                        </>
                    ) : (
                        <div className="py-6 flex flex-col items-center text-center space-y-5">
                            <div className="h-16 w-16 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 rounded-full flex items-center justify-center">
                                <Receipt className="h-8 w-8" />
                            </div>
                            <div className="space-y-1">
                                <h2 className="text-xl font-bold">Pembayaran Berhasil</h2>
                                <p className="text-emerald-700 dark:text-emerald-400 font-mono text-sm font-semibold">
                                    #{successTrx}
                                </p>
                                <p className="text-muted-foreground text-xs max-w-[260px] mx-auto pt-1">
                                    Transaksi telah tersimpan dan otomatis masuk ke Pendapatan.
                                </p>
                            </div>
                            <div className="w-full flex gap-2.5 pt-4 border-t border-border">
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={() => window.open(`/struk/${successTrx}`, "_blank")}
                                >
                                    <Receipt className="mr-2 h-4 w-4" /> Cetak Struk
                                </Button>
                                <Button className="flex-1" onClick={resetNewTransaction}>
                                    Transaksi Baru
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

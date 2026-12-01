"use client";

import { useState, useMemo } from "react";
import { createTransaksiB2B } from "@/actions/data";
import { formatRupiah, METODE_PEMBAYARAN } from "@/lib/format";
import type { Produk, Mitra, CartItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Plus, Minus, Search, ShoppingCart, Trash2, Receipt, Package, Truck, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export function PosB2BClient({
    produkList: initialProduk,
    mitraList,
}: {
    produkList: Produk[];
    mitraList: Mitra[];
}) {
    const [produkList, setProdukList] = useState<Produk[]>(initialProduk);
    const [prevInitial, setPrevInitial] = useState(initialProduk);
    if (initialProduk !== prevInitial) {
        setPrevInitial(initialProduk);
        setProdukList(initialProduk);
    }
    const [search, setSearch] = useState("");
    const [cart, setCart] = useState<CartItem[]>([]);

    const [mitraId, setMitraId] = useState<string>("");
    const [diskonNominal, setDiskonNominal] = useState(0);
    const [ongkir, setOngkir] = useState(0);
    const [jumlahDibayar, setJumlahDibayar] = useState(0);
    const [statusPengiriman, setStatusPengiriman] = useState("Diproses");
    const [jatuhTempo, setJatuhTempo] = useState<string>("");
    const [metodePembayaran, setMetodePembayaran] = useState("Transfer");
    const [catatan, setCatatan] = useState("");
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successTrx, setSuccessTrx] = useState("");

    const filteredProduk = useMemo(() => {
        const q = search.trim().toLowerCase();
        return produkList.filter(
            (p) =>
                !q ||
                p.nama.toLowerCase().includes(q) ||
                (p.deskripsi && p.deskripsi.toLowerCase().includes(q))
        );
    }, [produkList, search]);

    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const totalTagihan = Math.max(0, subtotal + ongkir - diskonNominal);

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
            setDiskonNominal(0);
            setOngkir(0);
            setJumlahDibayar(0);
        }
    }

    async function handleCheckout() {
        if (cart.length === 0 || isSubmitting) return;
        if (!mitraId) {
            toast.error("Pilih mitra/reseller terlebih dahulu!");
            return;
        }

        setIsSubmitting(true);
        const purchasedMap = new Map(cart.map((c) => [c.produk_id, c.jumlah]));
        const payload = cart.map((c) => ({
            produk_id: c.produk_id,
            nama_produk: c.nama,
            harga: c.harga,
            jumlah: c.jumlah,
            subtotal: c.subtotal,
        }));

        const result = await createTransaksiB2B(
            mitraId,
            payload,
            diskonNominal,
            ongkir,
            jumlahDibayar,
            statusPengiriman,
            jatuhTempo || null,
            metodePembayaran,
            catatan
        );

        setIsSubmitting(false);

        if (result.error) {
            toast.error(result.error);
            return;
        }

        setProdukList((prev) =>
            prev.map((p) => {
                const qty = purchasedMap.get(p.id);
                return qty ? { ...p, stok: Math.max(0, p.stok - qty) } : p;
            })
        );

        toast.success("Invoice B2B berhasil dibuat");
        setSuccessTrx(result.nomor || "INV-OK");
        setCart([]);
        setDiskonNominal(0);
        setOngkir(0);
        setJumlahDibayar(0);
        setCatatan("");
    }

    function resetNewTransaction() {
        setSuccessTrx("");
        setIsCheckoutOpen(false);
    }

    return (
        <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-110px)] gap-5">
            {/* KIRI - Katalog B2B */}
            <div className="flex-1 flex flex-col min-h-0 bg-card rounded-xl border border-border overflow-hidden">
                <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                    <h2 className="font-semibold text-base flex items-center gap-2">
                        <Truck className="h-4 w-4 text-primary" /> Katalog B2B & Konsinyasi
                    </h2>
                    <div className="relative w-full sm:w-64">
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
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    {produkList.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full py-12 text-muted-foreground space-y-2">
                            <Package className="h-10 w-10 opacity-30" />
                            <p className="text-sm">Belum ada produk untuk B2B.</p>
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
                                        className={`text-left flex flex-col justify-between relative overflow-hidden group border rounded-xl bg-card transition-all focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed min-h-[120px] ${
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
                        </div>
                    )}
                </div>
            </div>

            {/* KANAN - Keranjang B2B */}
            <div className="w-full lg:w-[410px] flex flex-col min-h-0 bg-card rounded-xl border border-border overflow-hidden">
                <div className="p-4 border-b border-border flex flex-col gap-3 bg-muted/30">
                    <div className="flex items-center justify-between">
                        <h2 className="font-semibold text-base flex items-center gap-2">
                            <ShoppingCart className="h-4 w-4 text-primary" />
                            Invoice B2B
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
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>

                    <div>
                        <Label className="text-xs mb-1.5 block text-muted-foreground">Mitra / Reseller</Label>
                        <Select value={mitraId} onValueChange={setMitraId}>
                            <SelectTrigger className="bg-card w-full">
                                <SelectValue placeholder="Pilih Mitra Konsinyasi" />
                            </SelectTrigger>
                            <SelectContent>
                                {mitraList.length === 0 ? (
                                    <SelectItem value="none" disabled>
                                        Belum ada mitra
                                    </SelectItem>
                                ) : (
                                    mitraList.map((m) => (
                                        <SelectItem key={m.id} value={m.id}>
                                            {m.nama} ({m.kategori})
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    {cart.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full py-12 text-muted-foreground">
                            <Package className="h-12 w-12 opacity-25 mb-3" />
                            <p className="text-sm font-medium">Keranjang B2B kosong</p>
                            <p className="text-xs mt-0.5">Klik produk dari katalog di sebelah kiri</p>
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
                                            className="h-6 w-6 rounded hover:bg-card flex items-center justify-center"
                                            onClick={() => updateQuantity(item.produk_id, -1)}
                                        >
                                            <Minus className="h-3 w-3" />
                                        </button>
                                        <span className="w-6 text-center text-xs font-semibold tabular-nums">{item.jumlah}</span>
                                        <button
                                            type="button"
                                            className="h-6 w-6 rounded hover:bg-card flex items-center justify-center"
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
                    <div className="flex justify-between font-bold text-base">
                        <span>Total Item</span>
                        <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {formatRupiah(subtotal)}
                        </span>
                    </div>

                    <Button
                        className="w-full h-11 font-semibold"
                        disabled={cart.length === 0 || !mitraId}
                        onClick={() => setIsCheckoutOpen(true)}
                    >
                        Proses Invoice B2B
                    </Button>
                </div>
            </div>

            {/* Checkout Modal B2B */}
            <Dialog open={isCheckoutOpen} onOpenChange={(v) => !isSubmitting && setIsCheckoutOpen(v)}>
                <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
                    {!successTrx ? (
                        <>
                            <DialogHeader>
                                <DialogTitle className="text-center">Buat Invoice B2B</DialogTitle>
                            </DialogHeader>

                            <div className="bg-muted/50 rounded-xl p-4 flex flex-col items-center justify-center border border-border">
                                <span className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                                    Total Tagihan
                                </span>
                                <span className="text-3xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                                    {formatRupiah(totalTagihan)}
                                </span>
                                <span className="text-xs text-muted-foreground mt-1">
                                    {totalTagihan - jumlahDibayar > 0
                                        ? `Sisa Tagihan: ${formatRupiah(totalTagihan - jumlahDibayar)}`
                                        : "Lunas / Tidak Ada Sisa Tagihan"}
                                </span>
                            </div>

                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Diskon (Rp)</Label>
                                        <Input
                                            type="number"
                                            value={diskonNominal}
                                            onChange={(e) => setDiskonNominal(Number(e.target.value) || 0)}
                                            placeholder="0"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Ongkir (Rp)</Label>
                                        <Input
                                            type="number"
                                            value={ongkir}
                                            onChange={(e) => setOngkir(Number(e.target.value) || 0)}
                                            placeholder="0"
                                        />
                                    </div>
                                </div>

                                <Separator />

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs text-emerald-700 dark:text-emerald-400">
                                            Terbayar / DP (Rp)
                                        </Label>
                                        <Input
                                            type="number"
                                            value={jumlahDibayar}
                                            onChange={(e) => setJumlahDibayar(Number(e.target.value) || 0)}
                                            placeholder="0 bila tempo"
                                            className="font-semibold"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Metode</Label>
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
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Jatuh Tempo</Label>
                                        <Input type="date" value={jatuhTempo} onChange={(e) => setJatuhTempo(e.target.value)} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Status Pengiriman</Label>
                                        <Select value={statusPengiriman} onValueChange={setStatusPengiriman}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Diproses">Diproses (Gudang)</SelectItem>
                                                <SelectItem value="Dikirim">Dikirim ke Kurir</SelectItem>
                                                <SelectItem value="Selesai">Selesai / Bawa Langsung</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs">Catatan Internal</Label>
                                    <Input
                                        value={catatan}
                                        onChange={(e) => setCatatan(e.target.value)}
                                        placeholder="Misal: Titip jual 2 minggu..."
                                    />
                                </div>
                            </div>

                            <Button onClick={handleCheckout} disabled={isSubmitting} className="w-full h-11 mt-2 font-semibold">
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Buat Invoice B2B
                            </Button>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-6 space-y-5 text-center">
                            <div className="w-16 h-16 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 rounded-full flex items-center justify-center">
                                <Receipt className="w-8 h-8" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold">Invoice Berhasil Dibuat</h3>
                                <p className="text-sm text-muted-foreground mt-1">
                                    Nomor: <span className="font-mono font-semibold text-foreground">{successTrx}</span>
                                </p>
                            </div>

                            <div className="w-full space-y-2.5 pt-4 border-t border-border">
                                <Button
                                    className="w-full"
                                    onClick={() => {
                                        window.open(`/invoice/${successTrx}`, "_blank");
                                        resetNewTransaction();
                                    }}
                                >
                                    <Receipt className="mr-2 h-4 w-4" /> Cetak Invoice A4
                                </Button>
                                <Button variant="outline" className="w-full" onClick={resetNewTransaction}>
                                    Transaksi Baru B2B
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

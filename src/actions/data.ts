"use server";

import { createClient, createAdminClient, getCurrentUser } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type {
    Kategori,
    Pendapatan,
    Pengeluaran,
    Karyawan,
    Penggajian,
    Produk,
    Mitra,
    TransaksiB2B,
} from "@/lib/types";

function cleanOptionalId(val: FormDataEntryValue | null): string | null {
    if (typeof val !== "string") return null;
    const trimmed = val.trim();
    if (!trimmed || trimmed === "none") return null;
    return trimmed;
}

// Explicit column projections to avoid over-fetching unused fields
const KATEGORI_COLS = "id, nama, tipe, deskripsi, created_at";
const PENDAPATAN_COLS = `id, tanggal, kategori_id, deskripsi, jumlah, metode_pembayaran, catatan, user_id, created_at, kategori(${KATEGORI_COLS})`;
const PENGELUARAN_COLS = `id, tanggal, kategori_id, deskripsi, jumlah, metode_pembayaran, catatan, user_id, created_at, kategori(${KATEGORI_COLS})`;
const KARYAWAN_COLS = "id, nama, email, telepon, posisi, gaji_pokok, tanggal_bergabung, status, created_at";
const PENGGAJIAN_COLS = `id, karyawan_id, periode_bulan, periode_tahun, gaji_pokok, tunjangan, potongan, bonus, total_gaji, status, tanggal_bayar, catatan, user_id, created_at, karyawan(${KARYAWAN_COLS})`;
const PRODUK_COLS = `id, nama, deskripsi, harga, stok, satuan, kategori_id, is_active, created_at, kategori(${KATEGORI_COLS})`;
const MITRA_COLS = "id, nama, kategori, tanggal_lahir, sosial_media, email, kontak_wa, alamat, created_at, updated_at";
const TRANSAKSI_B2B_COLS = `id, nomor_transaksi, mitra_id, tanggal, total, diskon, ongkir, total_tagihan, jumlah_dibayar, sisa_tagihan, status_pembayaran, status_pengiriman, jatuh_tempo, metode_pembayaran, catatan, nominal_retur, user_id, created_at, updated_at, mitra(${MITRA_COLS})`;

// ========== KATEGORI ==========
export async function getKategori(tipe?: "pendapatan" | "pengeluaran" | "produk") {
    const supabase = await createClient();
    let query = supabase.from("kategori").select(KATEGORI_COLS).order("nama");
    if (tipe) query = query.eq("tipe", tipe);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as unknown as Kategori[];
}

export async function upsertKategori(formData: FormData) {
    const supabase = await createClient();
    const id = cleanOptionalId(formData.get("id"));
    const payload = {
        nama: (formData.get("nama") as string).trim(),
        tipe: formData.get("tipe") as string,
        deskripsi: ((formData.get("deskripsi") as string) || "").trim() || null,
    };

    const query = id
        ? supabase.from("kategori").update(payload).eq("id", id).select("*").single()
        : supabase.from("kategori").insert(payload).select("*").single();

    const { data, error } = await query;
    if (error) return { error: error.message };

    revalidatePath("/dashboard/pendapatan");
    revalidatePath("/dashboard/pengeluaran");
    revalidatePath("/dashboard/produk");
    revalidatePath("/dashboard/produk/kategori");
    revalidatePath("/dashboard/pos");
    return { success: true, data };
}

export async function deleteKategori(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("kategori").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/produk");
    revalidatePath("/dashboard/produk/kategori");
    revalidatePath("/dashboard/pos");
    return { success: true };
}

// ========== PENDAPATAN ==========
export async function getPendapatan(bulan?: number, tahun?: number, limit = 500) {
    const supabase = await createClient();
    let query = supabase
        .from("pendapatan")
        .select(PENDAPATAN_COLS)
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false });

    if (bulan && tahun) {
        const start = `${tahun}-${String(bulan).padStart(2, "0")}-01`;
        const endMonth = bulan === 12 ? 1 : bulan + 1;
        const endYear = bulan === 12 ? tahun + 1 : tahun;
        const end = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;
        query = query.gte("tanggal", start).lt("tanggal", end);
    }

    const { data, error } = await query.limit(limit);
    if (error) throw error;
    return (data ?? []) as unknown as Pendapatan[];
}

export async function upsertPendapatan(formData: FormData) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    if (!user) return { error: "Unauthorized" };

    const id = cleanOptionalId(formData.get("id"));
    const payload = {
        tanggal: formData.get("tanggal") as string,
        kategori_id: cleanOptionalId(formData.get("kategori_id")),
        deskripsi: (formData.get("deskripsi") as string).trim(),
        jumlah: parseFloat(formData.get("jumlah") as string),
        metode_pembayaran: cleanOptionalId(formData.get("metode_pembayaran")),
        catatan: ((formData.get("catatan") as string) || "").trim() || null,
        user_id: user.id,
    };

    const query = id
        ? supabase.from("pendapatan").update(payload).eq("id", id).select("*, kategori(*)").single()
        : supabase.from("pendapatan").insert(payload).select("*, kategori(*)").single();

    const { data, error } = await query;
    if (error) return { error: error.message };

    revalidatePath("/dashboard/pendapatan");
    revalidatePath("/dashboard/laporan");
    revalidatePath("/dashboard");
    return { success: true, data };
}

export async function deletePendapatan(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("pendapatan").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/pendapatan");
    revalidatePath("/dashboard/laporan");
    revalidatePath("/dashboard");
    return { success: true };
}

// ========== PENGELUARAN ==========
export async function getPengeluaran(bulan?: number, tahun?: number, limit = 500) {
    const supabase = await createClient();
    let query = supabase
        .from("pengeluaran")
        .select(PENGELUARAN_COLS)
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false });

    if (bulan && tahun) {
        const start = `${tahun}-${String(bulan).padStart(2, "0")}-01`;
        const endMonth = bulan === 12 ? 1 : bulan + 1;
        const endYear = bulan === 12 ? tahun + 1 : tahun;
        const end = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;
        query = query.gte("tanggal", start).lt("tanggal", end);
    }

    const { data, error } = await query.limit(limit);
    if (error) throw error;
    return (data ?? []) as unknown as Pengeluaran[];
}

export async function upsertPengeluaran(formData: FormData) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    if (!user) return { error: "Unauthorized" };

    const id = cleanOptionalId(formData.get("id"));
    const payload = {
        tanggal: formData.get("tanggal") as string,
        kategori_id: cleanOptionalId(formData.get("kategori_id")),
        deskripsi: (formData.get("deskripsi") as string).trim(),
        jumlah: parseFloat(formData.get("jumlah") as string),
        metode_pembayaran: cleanOptionalId(formData.get("metode_pembayaran")),
        catatan: ((formData.get("catatan") as string) || "").trim() || null,
        user_id: user.id,
    };

    const query = id
        ? supabase.from("pengeluaran").update(payload).eq("id", id).select("*, kategori(*)").single()
        : supabase.from("pengeluaran").insert(payload).select("*, kategori(*)").single();

    const { data, error } = await query;
    if (error) return { error: error.message };

    revalidatePath("/dashboard/pengeluaran");
    revalidatePath("/dashboard/laporan");
    revalidatePath("/dashboard");
    return { success: true, data };
}

export async function deletePengeluaran(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("pengeluaran").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/pengeluaran");
    revalidatePath("/dashboard/laporan");
    revalidatePath("/dashboard");
    return { success: true };
}

// ========== KARYAWAN ==========
export async function getKaryawan() {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("karyawan")
        .select(KARYAWAN_COLS)
        .order("nama");
    if (error) throw error;
    return (data ?? []) as unknown as Karyawan[];
}

export async function upsertKaryawan(formData: FormData) {
    const supabase = await createClient();
    const id = cleanOptionalId(formData.get("id"));
    const payload = {
        nama: (formData.get("nama") as string).trim(),
        email: ((formData.get("email") as string) || "").trim() || null,
        telepon: ((formData.get("telepon") as string) || "").trim() || null,
        posisi: cleanOptionalId(formData.get("posisi")),
        gaji_pokok: parseFloat(formData.get("gaji_pokok") as string) || 0,
        tanggal_bergabung: formData.get("tanggal_bergabung") as string,
        status: (formData.get("status") as string) || "aktif",
    };

    const query = id
        ? supabase.from("karyawan").update(payload).eq("id", id).select("*").single()
        : supabase.from("karyawan").insert(payload).select("*").single();

    const { data, error } = await query;
    if (error) return { error: error.message };

    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/penggajian");
    return { success: true, data };
}

export async function deleteKaryawan(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("karyawan").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/karyawan");
    revalidatePath("/dashboard/penggajian");
    return { success: true };
}

// ========== PENGGAJIAN ==========
export async function getPenggajian(bulan?: number, tahun?: number, limit = 500) {
    const supabase = await createClient();
    let query = supabase
        .from("penggajian")
        .select(PENGGAJIAN_COLS)
        .order("created_at", { ascending: false });

    if (bulan) query = query.eq("periode_bulan", bulan);
    if (tahun) query = query.eq("periode_tahun", tahun);

    const { data, error } = await query.limit(limit);
    if (error) throw error;
    return (data ?? []) as unknown as Penggajian[];
}

export async function upsertPenggajian(formData: FormData) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    if (!user) return { error: "Unauthorized" };

    const id = cleanOptionalId(formData.get("id"));
    const gaji_pokok = parseFloat(formData.get("gaji_pokok") as string) || 0;
    const tunjangan = parseFloat(formData.get("tunjangan") as string) || 0;
    const potongan = parseFloat(formData.get("potongan") as string) || 0;
    const bonus = parseFloat(formData.get("bonus") as string) || 0;

    const payload = {
        karyawan_id: formData.get("karyawan_id") as string,
        periode_bulan: parseInt(formData.get("periode_bulan") as string, 10),
        periode_tahun: parseInt(formData.get("periode_tahun") as string, 10),
        gaji_pokok,
        tunjangan,
        potongan,
        bonus,
        total_gaji: gaji_pokok + tunjangan + bonus - potongan,
        status: (formData.get("status") as string) || "pending",
        tanggal_bayar: cleanOptionalId(formData.get("tanggal_bayar")),
        catatan: ((formData.get("catatan") as string) || "").trim() || null,
        user_id: user.id,
    };

    const query = id
        ? supabase.from("penggajian").update(payload).eq("id", id).select("*, karyawan(*)").single()
        : supabase.from("penggajian").insert(payload).select("*, karyawan(*)").single();

    const { data, error } = await query;
    if (error) return { error: error.message };

    revalidatePath("/dashboard/penggajian");
    revalidatePath("/dashboard");
    return { success: true, data };
}

export async function deletePenggajian(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("penggajian").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/penggajian");
    revalidatePath("/dashboard");
    return { success: true };
}

export async function bayarGaji(id: string) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    const today = new Date().toISOString().split("T")[0];

    const { data: gaji, error } = await supabase
        .from("penggajian")
        .update({ status: "dibayar", tanggal_bayar: today })
        .eq("id", id)
        .select("*, karyawan(*)")
        .single();

    if (error) return { error: error.message };

    if (gaji) {
        await supabase.from("pengeluaran").insert({
            tanggal: today,
            deskripsi: `Gaji ${gaji.karyawan?.nama || "Karyawan"} - ${gaji.periode_bulan}/${gaji.periode_tahun}`,
            jumlah: gaji.total_gaji,
            metode_pembayaran: "Transfer Bank",
            catatan: "Otomatis dari penggajian",
            user_id: user?.id,
        });
    }

    revalidatePath("/dashboard/penggajian");
    revalidatePath("/dashboard/pengeluaran");
    revalidatePath("/dashboard/laporan");
    revalidatePath("/dashboard");
    return { success: true, data: gaji };
}

// ========== PRODUK ==========
export async function getProduk(categoryId?: string) {
    const supabase = await createClient();
    let query = supabase
        .from("produk")
        .select(PRODUK_COLS)
        .eq("is_active", true)
        .order("nama");

    if (categoryId && categoryId !== "all") {
        query = query.eq("kategori_id", categoryId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as unknown as Produk[];
}

export async function upsertProduk(formData: FormData) {
    const supabase = await createClient();
    const id = cleanOptionalId(formData.get("id"));
    const payload = {
        nama: (formData.get("nama") as string).trim(),
        deskripsi: ((formData.get("deskripsi") as string) || "").trim() || null,
        harga: parseFloat(formData.get("harga") as string),
        stok: parseInt(formData.get("stok") as string, 10) || 0,
        satuan: ((formData.get("satuan") as string) || "pcs").trim() || "pcs",
        kategori_id: cleanOptionalId(formData.get("kategori_id")),
        is_active: true,
    };

    const query = id
        ? supabase.from("produk").update(payload).eq("id", id).select("*, kategori(*)").single()
        : supabase.from("produk").insert(payload).select("*, kategori(*)").single();

    const { data, error } = await query;
    if (error) return { error: error.message };

    revalidatePath("/dashboard/produk");
    revalidatePath("/dashboard/pos");
    revalidatePath("/dashboard/pos-b2b");
    return { success: true, data };
}

export async function deleteProduk(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("produk").update({ is_active: false }).eq("id", id);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/produk");
    revalidatePath("/dashboard/pos");
    revalidatePath("/dashboard/pos-b2b");
    return { success: true };
}

// ========== TRANSAKSI POS ==========
export async function getTransaksiById(idOrNomor: string) {
    const supabase = await createClient();
    let query = supabase.from("transaksi").select("*, transaksi_detail(*)");
    const isId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrNomor);
    query = isId ? query.eq("id", idOrNomor) : query.eq("nomor_transaksi", idOrNomor);

    const { data, error } = await query.single();
    if (error) return null;
    return data;
}

export async function createTransaksi(
    items: { produk_id: string; nama_produk: string; harga: number; jumlah: number; subtotal: number }[],
    diskon: number,
    diskon_persen: number,
    metode_pembayaran: string,
    catatan?: string
) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    if (!user) return { error: "Unauthorized" };

    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    const total_bayar = Math.max(0, total - diskon);
    const nomor = `TRX-${Date.now()}`;

    const { data: trx, error: trxError } = await supabase
        .from("transaksi")
        .insert({
            nomor_transaksi: nomor,
            total,
            diskon,
            diskon_persen,
            total_bayar,
            metode_pembayaran,
            catatan: catatan || null,
            user_id: user.id,
        })
        .select("id")
        .single();

    if (trxError) return { error: trxError.message };

    const details = items.map((item) => ({
        transaksi_id: trx.id,
        ...item,
    }));

    // Insert details, decrement stock for all items, and record pendapatan in parallel
    const results = await Promise.all([
        supabase.from("transaksi_detail").insert(details),
        supabase.from("pendapatan").insert({
            tanggal: new Date().toISOString().split("T")[0],
            deskripsi: `Transaksi POS ${nomor}`,
            jumlah: total_bayar,
            metode_pembayaran,
            catatan: `${items.length} item`,
            user_id: user.id,
        }),
        ...items.map((item) =>
            supabase.rpc("decrement_stok", { p_id: item.produk_id, p_jumlah: item.jumlah })
        ),
    ]);

    const firstError = results.find((r) => r.error)?.error;
    if (firstError) return { error: firstError.message };

    revalidatePath("/dashboard/pos");
    revalidatePath("/dashboard/produk");
    revalidatePath("/dashboard/pendapatan");
    revalidatePath("/dashboard/laporan");
    revalidatePath("/dashboard");
    return { success: true, nomor };
}

// ========== DASHBOARD STATS ==========
export async function getDashboardStats(userId?: string) {
    const supabase = await createClient();
    const now = new Date();
    const bulanIni = now.getMonth() + 1;
    const tahunIni = now.getFullYear();
    const currentMonthPrefix = `${tahunIni}-${String(bulanIni).padStart(2, "0")}`;

    const endMonth = bulanIni === 12 ? 1 : bulanIni + 1;
    const endYear = bulanIni === 12 ? tahunIni + 1 : tahunIni;
    const endDate = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;

    const sixMonthsAgoD = new Date(tahunIni, bulanIni - 6, 1);
    const sixMonthsAgoS = `${sixMonthsAgoD.getFullYear()}-${String(sixMonthsAgoD.getMonth() + 1).padStart(2, "0")}-01`;

    let allPQuery = supabase
        .from("pendapatan")
        .select("jumlah, tanggal")
        .gte("tanggal", sixMonthsAgoS)
        .lt("tanggal", endDate)
        .limit(5000);

    let allKQuery = supabase
        .from("pengeluaran")
        .select("jumlah, tanggal")
        .gte("tanggal", sixMonthsAgoS)
        .lt("tanggal", endDate)
        .limit(5000);

    let recentPQuery = supabase
        .from("pendapatan")
        .select("id, jumlah, tanggal, deskripsi, metode_pembayaran")
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5);

    let recentKQuery = supabase
        .from("pengeluaran")
        .select("id, jumlah, tanggal, deskripsi, metode_pembayaran")
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5);

    if (userId) {
        allPQuery = allPQuery.eq("user_id", userId);
        allKQuery = allKQuery.eq("user_id", userId);
        recentPQuery = recentPQuery.eq("user_id", userId);
        recentKQuery = recentKQuery.eq("user_id", userId);
    }

    const gQuery = userId
        ? Promise.resolve({ count: 0 })
        : supabase
              .from("penggajian")
              .select("id", { count: "exact", head: true })
              .eq("status", "pending");

    // Single parallel round-trip for all dashboard data
    const [allP, allK, recentP, recentK, penggajianPending] = await Promise.all([
        allPQuery,
        allKQuery,
        recentPQuery,
        recentKQuery,
        gQuery,
    ]);

    const pRows = allP.data || [];
    const kRows = allK.data || [];

    // Aggregate by YYYY-MM in a single O(n) pass
    const pByMonth = new Map<string, number>();
    const kByMonth = new Map<string, number>();

    for (const r of pRows) {
        const key = r.tanggal.slice(0, 7);
        pByMonth.set(key, (pByMonth.get(key) || 0) + Number(r.jumlah || 0));
    }
    for (const r of kRows) {
        const key = r.tanggal.slice(0, 7);
        kByMonth.set(key, (kByMonth.get(key) || 0) + Number(r.jumlah || 0));
    }

    const totalPendapatan = pByMonth.get(currentMonthPrefix) || 0;
    const totalPengeluaran = kByMonth.get(currentMonthPrefix) || 0;

    const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const chartData = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(tahunIni, bulanIni - 1 - i, 1);
        const m = d.getMonth() + 1;
        const y = d.getFullYear();
        const key = `${y}-${String(m).padStart(2, "0")}`;
        chartData.push({
            bulan: MONTHS_SHORT[m - 1],
            pendapatan: pByMonth.get(key) || 0,
            pengeluaran: kByMonth.get(key) || 0,
        });
    }

    const recentTransaksi = [
        ...(recentP.data || []).map((item) => ({ ...item, tipe: "pendapatan" as const })),
        ...(recentK.data || []).map((item) => ({ ...item, tipe: "pengeluaran" as const })),
    ]
        .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime())
        .slice(0, 6);

    return {
        totalPendapatan,
        totalPengeluaran,
        profit: totalPendapatan - totalPengeluaran,
        recentTransaksi,
        penggajianPending: penggajianPending.count || 0,
        chartData,
    };
}

// ========== MITRA (B2B) ==========
export async function getMitra() {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("mitra")
        .select(MITRA_COLS)
        .order("nama", { ascending: true });
    if (error) throw error;
    return (data ?? []) as unknown as Mitra[];
}

export async function upsertMitra(formData: FormData) {
    const supabase = await createClient();
    const id = cleanOptionalId(formData.get("id"));
    const payload = {
        nama: (formData.get("nama") as string).trim(),
        kategori: formData.get("kategori") as string,
        tanggal_lahir: cleanOptionalId(formData.get("tanggal_lahir")),
        sosial_media: ((formData.get("sosial_media") as string) || "").trim() || null,
        email: ((formData.get("email") as string) || "").trim() || null,
        kontak_wa: ((formData.get("kontak_wa") as string) || "").trim() || null,
        alamat: ((formData.get("alamat") as string) || "").trim() || null,
    };

    const query = id
        ? supabase.from("mitra").update(payload).eq("id", id).select("*").single()
        : supabase.from("mitra").insert(payload).select("*").single();

    const { data, error } = await query;
    if (error) return { error: error.message };

    revalidatePath("/dashboard/mitra");
    revalidatePath("/dashboard/pos-b2b");
    revalidatePath("/dashboard/tagihan");
    return { success: true, data };
}

export async function publicSubmitMitraForm(formData: FormData) {
    const adminSupabase = await createAdminClient();
    const payload = {
        nama: (formData.get("nama") as string).trim(),
        kategori: formData.get("kategori") as string,
        tanggal_lahir: cleanOptionalId(formData.get("tanggal_lahir")),
        sosial_media: ((formData.get("sosial_media") as string) || "").trim() || null,
        email: ((formData.get("email") as string) || "").trim() || null,
        kontak_wa: ((formData.get("kontak_wa") as string) || "").trim() || null,
        alamat: ((formData.get("alamat") as string) || "").trim() || null,
    };

    const { error } = await adminSupabase.from("mitra").insert(payload);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/mitra");
    return { success: true };
}

export async function deleteMitra(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("mitra").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/mitra");
    revalidatePath("/dashboard/pos-b2b");
    revalidatePath("/dashboard/tagihan");
    return { success: true };
}

// ========== TRANSAKSI B2B ==========
export async function getTransaksiB2B(mitraId?: string, limit = 100) {
    const supabase = await createClient();
    let query = supabase
        .from("transaksi_b2b")
        .select(TRANSAKSI_B2B_COLS)
        .order("tanggal", { ascending: false });

    if (mitraId) {
        query = query.eq("mitra_id", mitraId);
    }

    const { data, error } = await query.limit(limit);
    if (error) throw error;
    return (data ?? []) as unknown as TransaksiB2B[];
}

export async function getTransaksiB2BById(idOrNomor: string) {
    const supabase = await createClient();
    let query = supabase.from("transaksi_b2b").select("*, mitra(*), transaksi_b2b_detail(*)");
    const isId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrNomor);
    query = isId ? query.eq("id", idOrNomor) : query.eq("nomor_transaksi", idOrNomor);

    const { data, error } = await query.single();
    if (error) return null;
    return data;
}

export async function createTransaksiB2B(
    mitra_id: string,
    items: { produk_id: string; nama_produk: string; harga: number; jumlah: number; subtotal: number }[],
    diskon: number,
    ongkir: number,
    jumlah_dibayar: number,
    status_pengiriman: string,
    jatuh_tempo: string | null,
    metode_pembayaran: string,
    catatan?: string
) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    if (!user) return { error: "Unauthorized" };

    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    const total_tagihan = Math.max(0, total + ongkir - diskon);
    const sisa_tagihan = total_tagihan - jumlah_dibayar;

    let status_pembayaran = "Belum Bayar";
    if (jumlah_dibayar >= total_tagihan) {
        status_pembayaran = "Lunas";
    } else if (jumlah_dibayar > 0) {
        status_pembayaran = "DP/Parsial";
    }

    const nomor = `INV-${Date.now()}`;

    const { data: trx, error: trxError } = await supabase
        .from("transaksi_b2b")
        .insert({
            nomor_transaksi: nomor,
            mitra_id,
            total,
            diskon,
            ongkir,
            total_tagihan,
            jumlah_dibayar,
            sisa_tagihan,
            status_pembayaran,
            status_pengiriman,
            jatuh_tempo,
            metode_pembayaran,
            catatan: catatan || null,
            nominal_retur: 0,
            user_id: user.id,
        })
        .select("id")
        .single();

    if (trxError) return { error: trxError.message };

    const details = items.map((item) => ({
        transaksi_b2b_id: trx.id,
        ...item,
    }));

    const tasks: PromiseLike<unknown>[] = [
        supabase.from("transaksi_b2b_detail").insert(details),
        ...items.map((item) =>
            supabase.rpc("decrement_stok", { p_id: item.produk_id, p_jumlah: item.jumlah })
        ),
    ];

    if (jumlah_dibayar > 0) {
        tasks.push(
            supabase.from("pendapatan").insert({
                tanggal: new Date().toISOString().split("T")[0],
                deskripsi: `DP/Payment Invoice ${nomor}`,
                jumlah: jumlah_dibayar,
                metode_pembayaran,
                catatan: `Pembayaran B2B Mitra ID: ${mitra_id}`,
                user_id: user.id,
            })
        );
    }

    const results = (await Promise.all(tasks)) as { error: { message: string } | null }[];
    const firstError = results.find((r) => r?.error)?.error;
    if (firstError) return { error: firstError.message };

    revalidatePath("/dashboard/tagihan");
    revalidatePath("/dashboard/pos-b2b");
    revalidatePath("/dashboard/produk");
    revalidatePath("/dashboard/pendapatan");
    revalidatePath("/dashboard/laporan");
    revalidatePath("/dashboard");
    return { success: true, nomor };
}

export async function updateTransaksiB2B(formData: FormData) {
    const supabase = await createClient();
    const id = formData.get("id") as string;
    const jumlah_dibayar = Number(formData.get("jumlah_dibayar") || 0);
    const nominal_retur = Number(formData.get("nominal_retur") || 0);
    const total_tagihan = Number(formData.get("total_tagihan") || 0);
    const catatan = ((formData.get("catatan") as string) || "").trim() || null;

    const sisa_tagihan = total_tagihan - jumlah_dibayar - nominal_retur;
    let status_pembayaran = "Belum Bayar";
    if (sisa_tagihan <= 0) {
        status_pembayaran = "Lunas";
    } else if (jumlah_dibayar > 0) {
        status_pembayaran = "DP/Parsial";
    }

    const { data, error } = await supabase
        .from("transaksi_b2b")
        .update({
            jumlah_dibayar,
            nominal_retur,
            sisa_tagihan,
            status_pembayaran,
            catatan,
            updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("*, mitra(*)")
        .single();

    if (error) return { error: error.message };

    revalidatePath("/dashboard/tagihan");
    revalidatePath("/dashboard/pos-b2b");
    revalidatePath("/dashboard/mitra");
    return { success: true, data };
}

// ========== AUTH / USER MANAGEMENT (MASTER ONLY) ==========
export async function getAuthUsers() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role !== "Master") {
        return { error: "Akses Ditolak. Harus Master." };
    }

    const adminAuthClient = await createAdminClient();
    const { data: users, error } = await adminAuthClient.auth.admin.listUsers();
    if (error) return { error: error.message };

    const mapped = users.users.map((u) => ({
        id: u.id,
        email: u.email || "",
        role: u.user_metadata?.role || "Karyawan",
        last_sign_in_at: u.last_sign_in_at || null,
        created_at: u.created_at,
    }));

    return { data: mapped };
}

export async function createAuthUser(formData: FormData) {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role !== "Master") {
        return { error: "Akses Ditolak." };
    }

    const email = (formData.get("email") as string).trim();
    const password = formData.get("password") as string;
    const role = formData.get("role") as string;

    const adminAuthClient = await createAdminClient();
    const { data, error } = await adminAuthClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { role },
    });

    if (error) return { error: error.message };

    revalidatePath("/dashboard/akun");
    return {
        success: true,
        data: data.user
            ? {
                  id: data.user.id,
                  email: data.user.email || email,
                  role,
                  last_sign_in_at: null,
                  created_at: data.user.created_at,
              }
            : undefined,
    };
}

export async function resetUserPassword(userId: string, formData: FormData) {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role !== "Master") {
        return { error: "Akses Ditolak." };
    }

    const newPassword = formData.get("password") as string;
    const adminAuthClient = await createAdminClient();
    const { error } = await adminAuthClient.auth.admin.updateUserById(userId, {
        password: newPassword,
    });

    if (error) return { error: error.message };
    return { success: true };
}

export async function deleteAuthUser(userId: string) {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role !== "Master") {
        return { error: "Akses Ditolak." };
    }

    if (user.id === userId) {
        return { error: "Tidak dapat menghapus akun Anda sendiri!" };
    }

    const adminAuthClient = await createAdminClient();
    const { error } = await adminAuthClient.auth.admin.deleteUser(userId);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/akun");
    return { success: true };
}

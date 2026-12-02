-- =============================================
-- ERP Yuniari - Database Schema
-- Run this in Supabase SQL Editor
-- =============================================

-- Kategori untuk pendapatan & pengeluaran
CREATE TABLE IF NOT EXISTS kategori (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama VARCHAR(100) NOT NULL,
    tipe VARCHAR(20) NOT NULL CHECK (tipe IN ('pendapatan', 'pengeluaran')),
    deskripsi TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pendapatan (Income)
CREATE TABLE IF NOT EXISTS pendapatan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tanggal DATE NOT NULL,
    kategori_id UUID REFERENCES kategori(id) ON DELETE SET NULL,
    deskripsi TEXT NOT NULL,
    jumlah DECIMAL(15,2) NOT NULL,
    metode_pembayaran VARCHAR(50),
    catatan TEXT,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pengeluaran (Expenses)
CREATE TABLE IF NOT EXISTS pengeluaran (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tanggal DATE NOT NULL,
    kategori_id UUID REFERENCES kategori(id) ON DELETE SET NULL,
    deskripsi TEXT NOT NULL,
    jumlah DECIMAL(15,2) NOT NULL,
    metode_pembayaran VARCHAR(50),
    catatan TEXT,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Karyawan (Employee)
CREATE TABLE IF NOT EXISTS karyawan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama VARCHAR(200) NOT NULL,
    email VARCHAR(200),
    telepon VARCHAR(20),
    posisi VARCHAR(100),
    gaji_pokok DECIMAL(15,2) NOT NULL,
    tanggal_bergabung DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'aktif' CHECK (status IN ('aktif', 'nonaktif')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Penggajian (Payroll)
CREATE TABLE IF NOT EXISTS penggajian (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    karyawan_id UUID REFERENCES karyawan(id) ON DELETE CASCADE,
    periode_bulan INTEGER NOT NULL CHECK (periode_bulan BETWEEN 1 AND 12),
    periode_tahun INTEGER NOT NULL,
    gaji_pokok DECIMAL(15,2) NOT NULL,
    tunjangan DECIMAL(15,2) DEFAULT 0,
    potongan DECIMAL(15,2) DEFAULT 0,
    bonus DECIMAL(15,2) DEFAULT 0,
    total_gaji DECIMAL(15,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'dibayar', 'batal')),
    tanggal_bayar DATE,
    catatan TEXT,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(karyawan_id, periode_bulan, periode_tahun)
);

-- Produk/Layanan (untuk POS)
CREATE TABLE IF NOT EXISTS produk (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama VARCHAR(200) NOT NULL,
    deskripsi TEXT,
    harga DECIMAL(15,2) NOT NULL,
    stok INTEGER DEFAULT 0,
    satuan VARCHAR(50) DEFAULT 'pcs',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transaksi POS
CREATE TABLE IF NOT EXISTS transaksi (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_transaksi VARCHAR(50) UNIQUE NOT NULL,
    tanggal TIMESTAMPTZ DEFAULT NOW(),
    total DECIMAL(15,2) NOT NULL,
    diskon DECIMAL(15,2) DEFAULT 0,
    diskon_persen DECIMAL(5,2) DEFAULT 0,
    total_bayar DECIMAL(15,2) NOT NULL,
    metode_pembayaran VARCHAR(50),
    catatan TEXT,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Detail Transaksi POS
CREATE TABLE IF NOT EXISTS transaksi_detail (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaksi_id UUID REFERENCES transaksi(id) ON DELETE CASCADE,
    produk_id UUID REFERENCES produk(id) ON DELETE SET NULL,
    nama_produk VARCHAR(200) NOT NULL,
    harga DECIMAL(15,2) NOT NULL,
    jumlah INTEGER NOT NULL,
    subtotal DECIMAL(15,2) NOT NULL
);

-- Function to decrement stok
CREATE OR REPLACE FUNCTION decrement_stok(p_id UUID, p_jumlah INTEGER)
RETURNS void AS $$
BEGIN
    UPDATE produk SET stok = stok - p_jumlah WHERE id = p_id AND stok >= p_jumlah;
END;
$$ LANGUAGE plpgsql;

-- Mitra (B2B: Reseller, Agen, Maklon)
CREATE TABLE IF NOT EXISTS mitra (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama VARCHAR(200) NOT NULL,
    kategori VARCHAR(50) CHECK (kategori IN ('Reseller', 'Agen', 'Maklon')),
    tanggal_lahir DATE,
    sosial_media VARCHAR(200),
    email VARCHAR(200),
    kontak_wa VARCHAR(20),
    alamat TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transaksi B2B (Invoice / Konsinyasi)
CREATE TABLE IF NOT EXISTS transaksi_b2b (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_transaksi VARCHAR(50) UNIQUE NOT NULL,
    mitra_id UUID REFERENCES mitra(id) ON DELETE SET NULL,
    tanggal TIMESTAMPTZ DEFAULT NOW(),
    total DECIMAL(15,2) NOT NULL,
    diskon DECIMAL(15,2) DEFAULT 0,
    ongkir DECIMAL(15,2) DEFAULT 0,
    total_tagihan DECIMAL(15,2) NOT NULL,
    jumlah_dibayar DECIMAL(15,2) DEFAULT 0,
    sisa_tagihan DECIMAL(15,2) DEFAULT 0,
    status_pembayaran VARCHAR(20) DEFAULT 'Belum Bayar' CHECK (status_pembayaran IN ('Lunas', 'DP/Parsial', 'Belum Bayar')),
    status_pengiriman VARCHAR(20) DEFAULT 'Diproses' CHECK (status_pengiriman IN ('Diproses', 'Dikirim', 'Selesai')),
    jatuh_tempo DATE,
    metode_pembayaran VARCHAR(50),
    catatan TEXT,
    nominal_retur DECIMAL(15,2) DEFAULT 0,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Detail Transaksi B2B
CREATE TABLE IF NOT EXISTS transaksi_b2b_detail (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaksi_b2b_id UUID REFERENCES transaksi_b2b(id) ON DELETE CASCADE,
    produk_id UUID REFERENCES produk(id) ON DELETE SET NULL,
    nama_produk VARCHAR(200) NOT NULL,
    harga DECIMAL(15,2) NOT NULL,
    jumlah INTEGER NOT NULL,
    subtotal DECIMAL(15,2) NOT NULL
);

-- =============================================
-- Row Level Security (RLS)
-- =============================================

ALTER TABLE pendapatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE pengeluaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE penggajian ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE kategori ENABLE ROW LEVEL SECURITY;
ALTER TABLE karyawan ENABLE ROW LEVEL SECURITY;
ALTER TABLE produk ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi_detail ENABLE ROW LEVEL SECURITY;
ALTER TABLE mitra ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi_b2b ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi_b2b_detail ENABLE ROW LEVEL SECURITY;

-- =============================================
-- Row Level Security (RLS) POLICIES DENGAN ROLE
-- =============================================
-- Hapus policy lama jika sudah terlanjur dibuat:
DROP POLICY IF EXISTS "Authenticated users can do everything" ON pendapatan;
DROP POLICY IF EXISTS "Authenticated users can do everything" ON pengeluaran;
DROP POLICY IF EXISTS "Authenticated users can do everything" ON penggajian;
DROP POLICY IF EXISTS "Authenticated users can do everything" ON transaksi;
DROP POLICY IF EXISTS "Authenticated users can do everything" ON kategori;
DROP POLICY IF EXISTS "Authenticated users can do everything" ON karyawan;
DROP POLICY IF EXISTS "Authenticated users can do everything" ON produk;
DROP POLICY IF EXISTS "Authenticated users can do everything" ON transaksi_detail;

-- 1. Master & Chief boleh melakukan APAPUN (Akses Penuh ke semua tabel)
CREATE POLICY "Full access for Master and Chief" ON pendapatan FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON pengeluaran FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON penggajian FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON karyawan FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON kategori FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON produk FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON transaksi FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON transaksi_detail FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON mitra FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON transaksi_b2b FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));
CREATE POLICY "Full access for Master and Chief" ON transaksi_b2b_detail FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));

-- 2. Karyawan HANYA bisa akses apa yang dibutuhkan untuk bekerja di POS / Dashboard
-- Karyawan bisa bikin/lihat transaksi POS & Pendapatan Harian
CREATE POLICY "Karyawan can view and create pendapatan" ON pendapatan FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'Karyawan');
CREATE POLICY "Karyawan can view and create transaksi" ON transaksi FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'Karyawan');
CREATE POLICY "Karyawan can view and create transaksi_detail" ON transaksi_detail FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'Karyawan');

-- Karyawan BISA Lihat (SELECT) dan Tambah (INSERT) Produk & Kategori (Hanya baca & tambah dari POS, tapi dilarang DELETE)
CREATE POLICY "Karyawan access produk" ON produk FOR SELECT USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'Karyawan');
CREATE POLICY "Karyawan insert produk" ON produk FOR INSERT WITH CHECK (auth.jwt() -> 'user_metadata' ->> 'role' = 'Karyawan');
CREATE POLICY "Karyawan update produk" ON produk FOR UPDATE USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'Karyawan'); -- perlu update stok trx

CREATE POLICY "Karyawan view kategori" ON kategori FOR SELECT USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'Karyawan');

-- =============================================
-- Seed Data (Kategori defaults)
-- =============================================

INSERT INTO kategori (nama, tipe) VALUES
    ('Penjualan', 'pendapatan'),
    ('Jasa', 'pendapatan'),
    ('Lainnya', 'pendapatan'),
    ('Operasional', 'pengeluaran'),
    ('Gaji', 'pengeluaran'),
    ('Sewa', 'pengeluaran'),
    ('Utilitas', 'pengeluaran'),
    ('Perlengkapan', 'pengeluaran'),
    ('Lainnya', 'pengeluaran')
ON CONFLICT DO NOTHING;

-- =============================================
-- Short URL (URL Shortener)
-- =============================================

CREATE TABLE IF NOT EXISTS short_urls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    original_url TEXT NOT NULL,
    title VARCHAR(200),
    clicks INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    expires_at TIMESTAMPTZ,
    last_clicked_at TIMESTAMPTZ,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE short_urls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Full access for Master and Chief" ON short_urls;
DROP POLICY IF EXISTS "Karyawan view short_urls" ON short_urls;

CREATE POLICY "Full access for Master and Chief" ON short_urls
    FOR ALL USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('Master', 'Chief'));

CREATE POLICY "Karyawan view short_urls" ON short_urls
    FOR SELECT USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'Karyawan');

-- Atomic click counter for short URLs
CREATE OR REPLACE FUNCTION increment_short_url_clicks(p_code VARCHAR)
RETURNS void AS $$
BEGIN
    UPDATE short_urls
    SET clicks = clicks + 1,
        last_clicked_at = NOW()
    WHERE code = p_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- Performance Optimization (Indexes)
-- =============================================

-- Transaksi B2B & Tagihan
CREATE INDEX IF NOT EXISTS idx_transaksi_b2b_mitra_id ON transaksi_b2b(mitra_id);
CREATE INDEX IF NOT EXISTS idx_transaksi_b2b_tanggal ON transaksi_b2b(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_transaksi_b2b_status ON transaksi_b2b(status_pembayaran);
CREATE INDEX IF NOT EXISTS idx_transaksi_b2b_sisa ON transaksi_b2b(sisa_tagihan) WHERE sisa_tagihan > 0;

-- Transaksi POS
CREATE INDEX IF NOT EXISTS idx_transaksi_tanggal ON transaksi(tanggal DESC);

-- Details (FKs)
CREATE INDEX IF NOT EXISTS idx_transaksi_detail_transaksi_id ON transaksi_detail(transaksi_id);
CREATE INDEX IF NOT EXISTS idx_transaksi_b2b_detail_b2b_id ON transaksi_b2b_detail(transaksi_b2b_id);

-- Finance
CREATE INDEX IF NOT EXISTS idx_pendapatan_tanggal ON pendapatan(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_pengeluaran_tanggal ON pengeluaran(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_pendapatan_user_tanggal ON pendapatan(user_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_pengeluaran_user_tanggal ON pengeluaran(user_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_pendapatan_kategori ON pendapatan(kategori_id);
CREATE INDEX IF NOT EXISTS idx_pengeluaran_kategori ON pengeluaran(kategori_id);

-- HR
CREATE INDEX IF NOT EXISTS idx_penggajian_karyawan ON penggajian(karyawan_id);
CREATE INDEX IF NOT EXISTS idx_penggajian_status ON penggajian(status);
CREATE INDEX IF NOT EXISTS idx_penggajian_periode ON penggajian(periode_tahun DESC, periode_bulan DESC);

-- Mitra & Produk
CREATE INDEX IF NOT EXISTS idx_mitra_nama ON mitra(nama);
CREATE INDEX IF NOT EXISTS idx_produk_nama ON produk(nama);
CREATE INDEX IF NOT EXISTS idx_produk_active ON produk(is_active);
CREATE INDEX IF NOT EXISTS idx_produk_active_kategori ON produk(is_active, kategori_id);

-- Short URLs
CREATE INDEX IF NOT EXISTS idx_short_urls_code_active ON short_urls(code) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_short_urls_created_at ON short_urls(created_at DESC);


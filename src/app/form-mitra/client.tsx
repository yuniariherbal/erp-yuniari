"use client";

import { useState } from "react";
import { publicSubmitMitraForm } from "@/actions/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { toast } from "sonner";
import { CheckCircle2, Store, Building2, Sparkles } from "lucide-react";
import Link from "next/link";

export function MitraFormClient() {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    async function handleSubmit(formData: FormData) {
        const email = formData.get("email") as string;
        const kontakWa = formData.get("kontak_wa") as string;

        // Validasi Email (format sederhana)
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            toast.error("Format email tidak valid");
            return;
        }

        // Validasi Nomor WhatsApp (hanya angka dan tanda +)
        if (!/^[0-9+]+$/.test(kontakWa) || kontakWa.length < 10) {
            toast.error("Nomor WhatsApp tidak valid (minimal 10 digit angka)");
            return;
        }

        setLoading(true);
        const result = await publicSubmitMitraForm(formData);
        setLoading(false);

        if (result.error) {
            toast.error(result.error);
        } else {
            toast.success("Pendaftaran berhasil!");
            setSuccess(true);
        }
    }

    if (success) {
        return (
            <div className="min-h-screen bg-[#f9fbfa] flex flex-col justify-center items-center p-4">
                <Card className="w-full max-w-md border border-[#e1e5e8] shadow-sm rounded-xl overflow-hidden bg-white">
                    <CardHeader className="text-center pt-12 pb-6">
                        <div className="mx-auto bg-[#c3f0d2] text-[#00684a] w-16 h-16 rounded-full flex items-center justify-center mb-6">
                            <CheckCircle2 className="w-8 h-8" />
                        </div>
                        <CardTitle className="text-[28px] font-medium text-[#001e2b] tracking-tight">Terima Kasih!</CardTitle>
                        <CardDescription className="text-base mt-2 text-[#5c6c7a]">
                            Data pendaftaran kemitraan Anda telah kami terima. Tim kami akan segera menghubungi Anda melalui WhatsApp.
                        </CardDescription>
                    </CardHeader>
                    <CardFooter className="pb-12 justify-center">
                        <Button asChild className="rounded-full px-8 bg-transparent text-[#001e2b] border border-[#c1ccd6] hover:bg-[#f4f7f6]">
                            <Link href="/">Kembali ke Beranda</Link>
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f9fbfa] py-16 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-[640px] mx-auto space-y-10">
                <div className="text-center space-y-4">
                    <h1 className="text-4xl font-medium text-[#001e2b] tracking-tight">
                        Bergabung Menjadi Mitra
                    </h1>
                    <p className="text-lg text-[#5c6c7a] max-w-lg mx-auto">
                        Kembangkan bisnis Anda bersama Herbal Yuniari. Isi form di bawah ini dan jadilah bagian dari perjalanan sehat kami.
                    </p>
                </div>

                <Card className="border border-[#e1e5e8] shadow-sm rounded-xl bg-white overflow-hidden">
                    <CardHeader className="px-8 pt-8 pb-6 border-b border-[#eceff1]">
                        <CardTitle className="text-[22px] font-medium text-[#001e2b]">
                            Informasi Pendaftar
                        </CardTitle>
                        <CardDescription className="text-[14px] text-[#5c6c7a] mt-1">
                            Lengkapi data diri dan jenis kemitraan yang Anda inginkan
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="px-8 py-8">
                        <form action={handleSubmit} className="space-y-6">
                            <div className="space-y-5">
                                <div className="space-y-2">
                                    <Label htmlFor="nama" className="text-[14px] font-medium text-[#001e2b]">Nama Lengkap</Label>
                                    <Input id="nama" name="nama" placeholder="Masukkan nama lengkap Anda" required className="h-11 border-[#c1ccd6] rounded-md text-[16px] text-[#001e2b] focus-visible:ring-1 focus-visible:ring-[#00684a] focus-visible:border-[#00684a] focus-visible:ring-offset-0" />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div className="space-y-2">
                                        <Label htmlFor="kategori" className="text-[14px] font-medium text-[#001e2b]">Jenis Keagenan</Label>
                                        <Select name="kategori" defaultValue="Reseller">
                                            <SelectTrigger id="kategori" className="h-11 border-[#c1ccd6] rounded-md text-[16px] text-[#001e2b] focus:ring-1 focus:ring-[#00684a] focus:border-[#00684a] focus:ring-offset-0">
                                                <SelectValue placeholder="Pilih jenis" />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-md border-[#e1e5e8] shadow-sm">
                                                <SelectItem value="Reseller">
                                                    <div className="flex items-center gap-2">
                                                        <Store className="w-4 h-4 text-[#3d4f5b]" />
                                                        <span>Reseller</span>
                                                    </div>
                                                </SelectItem>
                                                <SelectItem value="Agen">
                                                    <div className="flex items-center gap-2">
                                                        <Building2 className="w-4 h-4 text-[#3d4f5b]" />
                                                        <span>Agen</span>
                                                    </div>
                                                </SelectItem>
                                                <SelectItem value="Maklon">
                                                    <div className="flex items-center gap-2">
                                                        <Sparkles className="w-4 h-4 text-[#3d4f5b]" />
                                                        <span>Maklon</span>
                                                    </div>
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="tanggal_lahir" className="text-[14px] font-medium text-[#001e2b]">Tanggal Lahir</Label>
                                        <Input id="tanggal_lahir" name="tanggal_lahir" type="date" required className="h-11 border-[#c1ccd6] rounded-md text-[16px] text-[#001e2b] focus-visible:ring-1 focus-visible:ring-[#00684a] focus-visible:border-[#00684a] focus-visible:ring-offset-0" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div className="space-y-2">
                                        <Label htmlFor="email" className="text-[14px] font-medium text-[#001e2b]">Email</Label>
                                        <Input id="email" name="email" type="email" placeholder="email@contoh.com" required className="h-11 border-[#c1ccd6] rounded-md text-[16px] text-[#001e2b] focus-visible:ring-1 focus-visible:ring-[#00684a] focus-visible:border-[#00684a] focus-visible:ring-offset-0" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="kontak_wa" className="text-[14px] font-medium text-[#001e2b]">Nomor WhatsApp</Label>
                                        <Input 
                                            id="kontak_wa" 
                                            name="kontak_wa" 
                                            type="tel" 
                                            placeholder="081234567890" 
                                            required 
                                            pattern="[0-9+]+"
                                            onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/[^0-9+]/g, ''); }}
                                            className="h-11 border-[#c1ccd6] rounded-md text-[16px] text-[#001e2b] focus-visible:ring-1 focus-visible:ring-[#00684a] focus-visible:border-[#00684a] focus-visible:ring-offset-0" 
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="sosial_media" className="text-[14px] font-medium text-[#001e2b]">Sosial Media</Label>
                                    <Input id="sosial_media" name="sosial_media" placeholder="Link Instagram / TikTok" className="h-11 border-[#c1ccd6] rounded-md text-[16px] text-[#001e2b] focus-visible:ring-1 focus-visible:ring-[#00684a] focus-visible:border-[#00684a] focus-visible:ring-offset-0" />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="alamat" className="text-[14px] font-medium text-[#001e2b]">Alamat Lengkap</Label>
                                    <Input id="alamat" name="alamat" placeholder="Alamat pengiriman / domisili" required className="h-11 border-[#c1ccd6] rounded-md text-[16px] text-[#001e2b] focus-visible:ring-1 focus-visible:ring-[#00684a] focus-visible:border-[#00684a] focus-visible:ring-offset-0" />
                                </div>
                            </div>

                            <div className="pt-4">
                                <Button
                                    type="submit"
                                    className="w-full h-[44px] text-[14px] font-semibold bg-primary hover:bg-[#00b545] text-primary-foreground rounded-full transition-colors border-0"
                                    disabled={loading}
                                >
                                    {loading ? "Mengirim Data..." : "Kirim Pendaftaran"}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <p className="text-center text-[13px] text-[#7c8c9a]">
                    Dengan mendaftar, Anda menyetujui syarat & ketentuan kemitraan Herbal Yuniari.
                </p>
            </div>
        </div>
    );
}

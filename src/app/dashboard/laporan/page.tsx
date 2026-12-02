import { getPendapatan, getPengeluaran } from "@/actions/data";
import { LaporanClient } from "./client";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function LaporanPage() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role === "Karyawan") {
        redirect("/dashboard/pos");
    }

    const [pendapatan, pengeluaran] = await Promise.all([
        getPendapatan(undefined, undefined, 2000),
        getPengeluaran(undefined, undefined, 2000),
    ]);

    return (
        <LaporanClient
            pendapatan={pendapatan || []}
            pengeluaran={pengeluaran || []}
        />
    );
}

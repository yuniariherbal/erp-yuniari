import { getProduk, getMitra } from "@/actions/data";
import { PosB2BClient } from "./client";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function PosB2BPage() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role === "Karyawan") {
        redirect("/dashboard/pos");
    }

    const [produk, mitra] = await Promise.all([
        getProduk(),
        getMitra(),
    ]);

    return <PosB2BClient produkList={produk || []} mitraList={mitra || []} />;
}

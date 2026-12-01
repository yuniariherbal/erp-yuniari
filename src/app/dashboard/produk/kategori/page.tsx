import { getKategori } from "@/actions/data";
import { KategoriProdukClient } from "./client";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function KategoriProdukPage() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role === "Karyawan") {
        redirect("/dashboard/pos");
    }

    const data = await getKategori("produk");
    return <KategoriProdukClient data={data || []} />;
}

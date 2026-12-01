import { getKaryawan } from "@/actions/data";
import { KaryawanClient } from "./client";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function KaryawanPage() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role === "Karyawan") {
        redirect("/dashboard/pos");
    }

    const data = await getKaryawan();
    return <KaryawanClient data={data || []} />;
}

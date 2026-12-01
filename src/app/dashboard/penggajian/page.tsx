import { getPenggajian, getKaryawan } from "@/actions/data";
import { PenggajianClient } from "./client";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function PenggajianPage() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role === "Karyawan") {
        redirect("/dashboard/pos");
    }

    const [data, karyawan] = await Promise.all([
        getPenggajian(),
        getKaryawan(),
    ]);

    return <PenggajianClient data={data || []} karyawanList={karyawan || []} />;
}

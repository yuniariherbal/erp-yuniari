import { getMitra } from "@/actions/data";
import { MitraClient } from "./client";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function MitraPage() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role === "Karyawan") {
        redirect("/dashboard/pos");
    }

    const data = await getMitra();
    return <MitraClient data={data || []} />;
}

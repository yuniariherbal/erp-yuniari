import { getShortUrls } from "@/actions/short-url";
import { ShortUrlClient } from "./client";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function ShortUrlPage() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role === "Karyawan") {
        redirect("/dashboard/pos");
    }

    const data = await getShortUrls();
    return <ShortUrlClient data={data || []} />;
}

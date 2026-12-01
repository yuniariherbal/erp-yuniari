import { getTransaksiB2B, getMitra } from "@/actions/data";
import { TagihanClient } from "./client";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function TagihanPage({
    searchParams,
}: {
    searchParams: Promise<{ mitraId?: string }>;
}) {
    const [user, { mitraId }] = await Promise.all([
        getCurrentUser(),
        searchParams,
    ]);

    if (user?.user_metadata?.role === "Karyawan") {
        redirect("/dashboard/pos");
    }

    const [data, mitraList] = await Promise.all([
        getTransaksiB2B(mitraId),
        getMitra(),
    ]);

    return <TagihanClient data={data || []} mitraList={mitraList || []} initialMitraId={mitraId} />;
}

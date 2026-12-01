import { getPendapatan, getKategori } from "@/actions/data";
import { PendapatanClient } from "./client";

export default async function PendapatanPage() {
    const [data, kategori] = await Promise.all([
        getPendapatan(),
        getKategori("pendapatan"),
    ]);

    return <PendapatanClient data={data || []} kategoriList={kategori || []} />;
}

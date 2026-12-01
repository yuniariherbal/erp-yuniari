import { getPengeluaran, getKategori } from "@/actions/data";
import { PengeluaranClient } from "./client";

export default async function PengeluaranPage() {
    const [data, kategori] = await Promise.all([
        getPengeluaran(),
        getKategori("pengeluaran"),
    ]);

    return <PengeluaranClient data={data || []} kategoriList={kategori || []} />;
}

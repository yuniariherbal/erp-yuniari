"use client";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    CartesianGrid,
} from "recharts";
import { formatRupiah } from "@/lib/format";

type ChartData = {
    bulan: string;
    pendapatan: number;
    pengeluaran: number;
};

export function DashboardChart({ data }: { data: ChartData[] }) {
    if (data.every((d) => d.pendapatan === 0 && d.pengeluaran === 0)) {
        return (
            <div className="flex h-[280px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                Belum ada data transaksi untuk ditampilkan
            </div>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={290}>
            <BarChart data={data} barGap={6} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                    dataKey="bulan"
                    axisLine={false}
                    tickLine={false}
                    fontSize={12}
                    tick={{ fill: "var(--muted-foreground)" }}
                />
                <YAxis
                    axisLine={false}
                    tickLine={false}
                    fontSize={11}
                    tick={{ fill: "var(--muted-foreground)" }}
                    tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}jt` : v >= 1000 ? `${(v / 1000).toFixed(0)}rb` : String(v))}
                />
                <Tooltip
                    cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                    formatter={(value) => formatRupiah(Number(value || 0))}
                    contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--card)",
                        color: "var(--card-foreground)",
                        boxShadow: "0 8px 24px rgba(0, 30, 43, 0.08)",
                        fontSize: "13px",
                    }}
                />
                <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
                />
                <Bar dataKey="pendapatan" name="Pendapatan" fill="#00684a" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="pengeluaran" name="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
        </ResponsiveContainer>
    );
}

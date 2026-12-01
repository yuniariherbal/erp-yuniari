import { getCurrentUser } from "@/lib/supabase/server";
import { DashboardShell } from "./shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const user = await getCurrentUser();
    const role = (user?.user_metadata?.role as string) || "Karyawan";
    const email = user?.email ? user.email.split("@")[0] : "Pengguna";

    return (
        <DashboardShell role={role} email={email}>
            {children}
        </DashboardShell>
    );
}

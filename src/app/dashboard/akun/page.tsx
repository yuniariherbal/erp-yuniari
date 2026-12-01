import { getAuthUsers } from "@/actions/data";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ManageAkunClient } from "./client";

export default async function AkunPage() {
    const user = await getCurrentUser();
    if (user?.user_metadata?.role !== "Master") {
        redirect("/dashboard");
    }

    const response = await getAuthUsers();
    const usersList = response.data || [];

    return <ManageAkunClient usersList={usersList} currentUserId={user.id} />;
}

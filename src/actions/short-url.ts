"use server";

import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import type { ShortUrl } from "@/lib/types";

const SHORT_URL_COLS =
    "id, code, original_url, title, clicks, is_active, expires_at, last_clicked_at, user_id, created_at, updated_at";

const CODE_REGEX = /^[a-zA-Z0-9_-]{2,50}$/;
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function generateShortCode(length = 6): string {
    const bytes = randomBytes(length);
    let result = "";
    for (let i = 0; i < length; i++) {
        result += ALPHABET[bytes[i] % ALPHABET.length];
    }
    return result;
}

function normalizeAndValidateUrl(raw: string): { url?: string; error?: string } {
    const trimmed = raw.trim();
    if (!trimmed) {
        return { error: "URL tujuan wajib diisi." };
    }

    // Allow internal relative paths like /form-mitra
    if (trimmed.startsWith("/")) {
        if (trimmed.startsWith("//")) {
            return { error: "Format path internal tidak valid." };
        }
        return { url: trimmed };
    }

    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

    try {
        const parsed = new URL(withProtocol);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return { error: "URL harus menggunakan protokol http:// atau https://." };
        }
        return { url: parsed.toString() };
    } catch {
        return { error: "Format URL tujuan tidak valid." };
    }
}

export async function getShortUrls(limit = 200): Promise<ShortUrl[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("short_urls")
        .select(SHORT_URL_COLS)
        .order("created_at", { ascending: false })
        .limit(limit);

    if (error) throw error;
    return (data ?? []) as unknown as ShortUrl[];
}

export async function upsertShortUrl(formData: FormData) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    if (!user) return { error: "Unauthorized" };

    const role = (user.user_metadata?.role as string) || "Karyawan";
    if (role === "Karyawan") {
        return { error: "Akses ditolak. Hanya Master dan Chief yang dapat mengelola Short URL." };
    }

    const rawId = formData.get("id");
    const id = typeof rawId === "string" && rawId.trim() ? rawId.trim() : null;

    const { url: validatedUrl, error: urlError } = normalizeAndValidateUrl(
        (formData.get("original_url") as string) || ""
    );
    if (urlError || !validatedUrl) {
        return { error: urlError || "URL tujuan tidak valid." };
    }

    const rawCode = ((formData.get("code") as string) || "").trim();
    const code = rawCode || generateShortCode(6);

    if (!CODE_REGEX.test(code)) {
        return {
            error: "Slug hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_) dengan panjang 2–50 karakter.",
        };
    }

    const title = ((formData.get("title") as string) || "").trim() || null;
    const rawExpires = ((formData.get("expires_at") as string) || "").trim();
    const expires_at = rawExpires ? new Date(rawExpires).toISOString() : null;
    const is_active = formData.get("is_active") !== "false";

    const payload = {
        code,
        original_url: validatedUrl,
        title,
        is_active,
        expires_at,
        updated_at: new Date().toISOString(),
        ...(id ? {} : { user_id: user.id }),
    };

    const query = id
        ? supabase.from("short_urls").update(payload).eq("id", id).select(SHORT_URL_COLS).single()
        : supabase.from("short_urls").insert(payload).select(SHORT_URL_COLS).single();

    const { data, error } = await query;
    if (error) {
        if (error.code === "23505") {
            return { error: `Slug "${code}" sudah digunakan. Silakan pilih slug lain.` };
        }
        return { error: error.message };
    }

    revalidatePath("/dashboard/short-url");
    return { success: true, data };
}

export async function toggleShortUrlStatus(id: string, isActive: boolean) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    if (!user) return { error: "Unauthorized" };

    const { data, error } = await supabase
        .from("short_urls")
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(SHORT_URL_COLS)
        .single();

    if (error) return { error: error.message };

    revalidatePath("/dashboard/short-url");
    return { success: true, data };
}

export async function deleteShortUrl(id: string) {
    const [supabase, user] = await Promise.all([createClient(), getCurrentUser()]);
    if (!user) return { error: "Unauthorized" };

    const { error } = await supabase.from("short_urls").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePath("/dashboard/short-url");
    return { success: true };
}

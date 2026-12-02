import { NextRequest, NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

function renderErrorHtml(title: string, message: string, status: number) {
    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} - ERP Yuniari</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 1rem; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 2rem; max-width: 420px; width: 100%; text-align: center; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    h1 { margin: 0 0 0.5rem; font-size: 1.25rem; }
    p { margin: 0; color: #64748b; font-size: 0.9rem; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
        status,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
        },
    });
}

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ code: string }> }
) {
    const { code } = await context.params;
    const trimmedCode = (code || "").trim();

    if (!trimmedCode || !/^[a-zA-Z0-9_-]{2,50}$/.test(trimmedCode)) {
        return renderErrorHtml("Link Tidak Ditemukan", "Tautan pendek yang Anda buka tidak valid.", 404);
    }

    const adminSupabase = await createAdminClient();
    const { data, error } = await adminSupabase
        .from("short_urls")
        .select("id, original_url, is_active, expires_at")
        .eq("code", trimmedCode)
        .maybeSingle();

    if (error || !data) {
        return renderErrorHtml(
            "Link Tidak Ditemukan",
            "Tautan pendek yang Anda cari tidak tersedia atau sudah dihapus.",
            404
        );
    }

    if (!data.is_active) {
        return renderErrorHtml(
            "Link Nonaktif",
            "Tautan pendek ini sedang dinonaktifkan oleh administrator.",
            410
        );
    }

    if (data.expires_at && new Date(data.expires_at).getTime() <= Date.now()) {
        return renderErrorHtml(
            "Link Kedaluwarsa",
            "Masa berlaku tautan pendek ini telah berakhir.",
            410
        );
    }

    // Resolve safe redirect destination (supports both https://... and internal /path)
    let destination: URL;
    try {
        destination = data.original_url.startsWith("/")
            ? new URL(data.original_url, request.url)
            : new URL(data.original_url);

        if (destination.protocol !== "http:" && destination.protocol !== "https:") {
            return renderErrorHtml("Link Tidak Valid", "Tujuan tautan tidak didukung.", 400);
        }
    } catch {
        return renderErrorHtml("Link Tidak Valid", "Format tujuan tautan tidak valid.", 400);
    }

    // Non-blocking click tracking after redirect response is sent
    after(async () => {
        try {
            const { error: rpcError } = await adminSupabase.rpc("increment_short_url_clicks", {
                p_code: trimmedCode,
            });
            if (rpcError) {
                // Fallback if RPC function is not yet created
                const { data: current } = await adminSupabase
                    .from("short_urls")
                    .select("clicks")
                    .eq("id", data.id)
                    .single();
                await adminSupabase
                    .from("short_urls")
                    .update({
                        clicks: (current?.clicks || 0) + 1,
                        last_clicked_at: new Date().toISOString(),
                    })
                    .eq("id", data.id);
            }
        } catch {
            // Do not fail redirect on analytics error
        }
    });

    const response = NextResponse.redirect(destination, { status: 307 });
    response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
}

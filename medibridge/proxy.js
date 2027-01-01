import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { getSupabaseCredentials } from "./lib/supabase/env";

// Workspace navigation only. APIs verify their own bearer, and RLS protects rows.
export async function proxy(request) {
  const changed = [];
  const unavailable = () => new NextResponse(
    "We could not check your workspace. Reload to try again. For an emergency, Call 102.",
    { status: 503, headers: { "Cache-Control": "private, no-store" } },
  );
  try {
    const { url, key } = getSupabaseCredentials();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(items) {
          for (const item of items) request.cookies.set(item.name, item.value);
          changed.push(...items);
        },
      },
      global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8000) }) },
    });
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error && (error.status >= 500 || error.name === "AuthRetryableFetchError")) return unavailable();
    let destination = "/login";
    if (user) {
      const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (!["patient", "doctor", "admin", "emergency"].includes(data?.role)) return unavailable();
      destination = request.nextUrl.pathname.split("/")[1] === data.role ? null : "/" + data.role + "/dashboard";
    }
    const response = destination
      ? NextResponse.redirect(new URL(destination, request.url))
      : NextResponse.next({ request });
    for (const { name, value, options } of changed) response.cookies.set(name, value, options);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  } catch {
    return unavailable();
  }
}

export const config = { matcher: ["/patient/:path*", "/doctor/:path*", "/admin/:path*", "/emergency/:path*"] };

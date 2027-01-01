import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseCredentials } from "./lib/supabase/env";

const PORTALS = {
  "/patient": "patient",
  "/doctor": "doctor",
  "/emergency": "emergency",
  "/admin": "admin",
};

const HOME = {
  patient: "/patient/dashboard",
  doctor: "/doctor/dashboard",
  emergency: "/emergency/dashboard",
  admin: "/admin/dashboard",
};

const AUTH_PAGES = new Set(["/login", "/register"]);

// Sends each account to its own portal, so a patient never lands in the doctor
// workspace and vice versa. This is convenience, not security: the database
// refuses another account's rows whatever the URL says (see supabase/migrations
// and supabase/checks.sql).
export async function proxy(request) {
  let response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  const portal = PORTALS[Object.keys(PORTALS).find((path) => pathname.startsWith(path))];
  const isAuthPage = AUTH_PAGES.has(pathname);
  const isPasswordSetup = pathname === "/set-password";

  if (!portal && !isAuthPage && !isPasswordSetup) return response;

  try {
    const { url, key } = getSupabaseCredentials();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (isPasswordSetup) return response;

    if (!user && portal) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    if (!user) return response;

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    // Without a readable role, no dashboard can be chosen safely.
    if (error || !profile) return response;

    if (isAuthPage) {
      const home = HOME[profile.role];
      return home ? NextResponse.redirect(new URL(home, request.url)) : response;
    }

    if (profile.role !== portal) {
      return NextResponse.redirect(new URL(HOME[profile.role] ?? "/login", request.url));
    }

    return response;
  } catch {
    // Supabase is not configured in this environment: leave routing alone.
    return response;
  }
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/set-password",
    "/patient/:path*",
    "/doctor/:path*",
    "/emergency/:path*",
    "/admin/:path*",
  ],
};

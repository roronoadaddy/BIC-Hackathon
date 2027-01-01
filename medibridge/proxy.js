import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseCredentials } from "./lib/supabase/env";

const PORTALS = {
  "/patient": "patient",
  "/doctor": "doctor",
  "/admin": "admin",
};

const HOME = {
  patient: "/patient/dashboard",
  doctor: "/doctor/dashboard",
  admin: "/admin/dashboard",
};

// Sends each account to its own portal, so a patient never lands in the doctor
// workspace and vice versa. This is convenience, not security: the database
// refuses another account's rows whatever the URL says (see supabase/migrations
// and supabase/checks.sql).
export async function proxy(request) {
  let response = NextResponse.next({ request });
  const portal = PORTALS[Object.keys(PORTALS).find((path) => request.nextUrl.pathname.startsWith(path))];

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

    if (!user) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    // Emergency is a labelled demo route: any signed-in account may look at it.
    if (!portal) return response;

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    // Without a readable role there is nothing to enforce here; the page itself
    // shows the error. Redirecting would only bounce the account in circles.
    if (error || !profile) return response;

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
    "/patient/:path*",
    "/doctor/:path*",
    "/emergency/:path*",
    "/admin/:path*",
  ],
};

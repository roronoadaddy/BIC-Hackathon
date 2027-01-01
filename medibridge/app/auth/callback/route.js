import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

function getRedirectTarget(next, origin) {
  if (!next) return new URL("/patient/dashboard", origin);

  const target = new URL(next, origin);
  return target.origin === origin
    ? target
    : new URL("/patient/dashboard", origin);
}

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const next = requestUrl.searchParams.get("next");

  if (code || (tokenHash && type === "invite")) {
    const supabase = await createClient();
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "invite" });

    if (!error) {
      return NextResponse.redirect(getRedirectTarget(next, requestUrl.origin));
    }
  }

  if (next === "/reset-password" || next === "/set-password") {
    return NextResponse.redirect(
      new URL(`${next}?error=auth_callback`, requestUrl.origin),
    );
  }

  return NextResponse.redirect(
    new URL("/login?error=auth_callback", requestUrl.origin),
  );
}

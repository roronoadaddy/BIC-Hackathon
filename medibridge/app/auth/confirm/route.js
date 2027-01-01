import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

function redirectToPasswordSetup(origin, failed = false) {
  const url = new URL("/set-password", origin);
  if (failed) url.searchParams.set("error", "auth_callback");

  const response = NextResponse.redirect(url, 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request) {
  const { origin, searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");

  if (!tokenHash || searchParams.get("type") !== "invite") {
    console.error("Doctor invitation confirmation is missing an invite token.");
    return redirectToPasswordSetup(origin, true);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "invite",
  });

  if (error) {
    console.error("Supabase doctor invitation verification failed.", {
      code: error.code,
      status: error.status,
      message: error.message.replaceAll(tokenHash, "[redacted]"),
    });
    return redirectToPasswordSetup(origin, true);
  }

  if (!data.session) {
    console.error("Supabase verified a doctor invitation without returning a session.");
    return redirectToPasswordSetup(origin, true);
  }

  return redirectToPasswordSetup(origin);
}

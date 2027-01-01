import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

const TOKEN_TYPES = new Set(["invite", "recovery", "signup"]);

function getRedirectTarget(next, origin) {
  if (!next) return new URL("/patient/dashboard", origin);

  const target = new URL(next, origin);
  return target.origin === origin
    ? target
    : new URL("/patient/dashboard", origin);
}

function getFlowPage(next, type) {
  if (next === "/set-password" || next === "/reset-password") return next;
  if (type === "invite") return "/set-password";
  if (type === "recovery") return "/reset-password";
  return null;
}

function redirectAfterCallbackError(next, type, origin) {
  const flowPage = getFlowPage(next, type);
  const path = flowPage
    ? `${flowPage}?error=auth_callback`
    : "/login?error=auth_callback";

  return NextResponse.redirect(new URL(path, origin));
}

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const next = requestUrl.searchParams.get("next");
  const tokenType = TOKEN_TYPES.has(type) ? type : null;
  const providerError = requestUrl.searchParams.get("error");
  const providerErrorCode = requestUrl.searchParams.get("error_code");

  if (providerError) {
    console.error("Supabase auth callback returned an error.", {
      type,
      code: providerErrorCode,
    });
    return redirectAfterCallbackError(next, type, requestUrl.origin);
  }

  if (code || (tokenHash && tokenType)) {
    const supabase = await createClient();
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tokenType });

    if (error) {
      console.error("Supabase auth callback verification failed.", {
        type,
        code: error.code,
        message: error.message,
      });
      return redirectAfterCallbackError(next, type, requestUrl.origin);
    }

    const defaultTarget = type === "invite"
      ? "/set-password"
      : type === "recovery"
        ? "/reset-password"
        : "/patient/dashboard";
    return NextResponse.redirect(
      getRedirectTarget(next ?? defaultTarget, requestUrl.origin),
    );
  }

  console.error("Supabase auth callback received no usable verification token.", {
    type,
    hasNext: Boolean(next),
  });
  return redirectAfterCallbackError(next, type, requestUrl.origin);
}

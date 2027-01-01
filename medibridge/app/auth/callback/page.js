"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

export default function AuthCallback() {
  const router = useRouter();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const url = new URL(window.location.href);
    const params = url.hash ? new URLSearchParams(url.hash.slice(1)) : url.searchParams;
    window.history.replaceState(window.history.state, "", url.pathname);

    if (window.opener && !params.has("token_hash") && !params.has("access_token") && !url.searchParams.has("next")) {
      window.opener.postMessage({ kind: "google-callback", code: params.get("code") }, url.origin);
      return;
    }

    async function verify() {
      const auth = createClient().auth;
      const token = params.get("token_hash");
      const code = params.get("code");
      const type = params.get("type");
      const pages = { email: "/patient/dashboard", signup: "/patient/dashboard", recovery: "/reset-password", invite: "/set-password" };
      let destination = Object.hasOwn(pages, type) ? pages[type] : null;
      let result;
      if (token && destination) {
        result = await auth.verifyOtp({ token_hash: token, type });
      } else if (code) {
        result = await auth.exchangeCodeForSession(code);
        const next = url.searchParams.get("next");
        destination = url.pathname === "/auth/confirm" ? "/set-password"
          : next === "/reset-password" ? next : "/patient/dashboard";
      } else if (destination && params.get("access_token") && params.get("refresh_token")) {
        result = await auth.setSession({
          access_token: params.get("access_token"), refresh_token: params.get("refresh_token"),
        });
      } else throw new Error();
      if (result.error || !result.data.session) throw new Error();
      router.replace(destination);
    }
    verify().catch(() => setFailed(true));
  }, [router]);

  return (
    <main className="p-8">
      <h1 className="sr-only">Account verification</h1>
      <p role="status">
        {failed
          ? <>Invalid or expired link. <Link className="underline" href="/login">Return to login</Link></>
          : "Verifying your account…"}
      </p>
    </main>
  );
}

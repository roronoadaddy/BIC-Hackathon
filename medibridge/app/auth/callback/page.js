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

    if (window.opener && !params.has("token_hash")) {
      window.opener.postMessage({ kind: "google-callback", code: params.get("code") }, url.origin);
      return;
    }

    async function verify() {
      const type = params.get("type");
      const token = params.get("token_hash");
      const pages = { signup: "/patient/dashboard", recovery: "/reset-password", invite: "/set-password" };
      if (!token || !Object.hasOwn(pages, type)) throw new Error();
      const { data, error } = await createClient().auth.verifyOtp({ token_hash: token, type });
      if (error || !data.session) throw new Error();
      router.replace(pages[type]);
    }
    verify().catch(() => setFailed(true));
  }, [router]);

  return <main className="p-8" role="status">{failed
    ? <>Invalid or expired link. <Link href="/login">Return to login</Link></>
    : "Verifying your account…"}</main>;
}

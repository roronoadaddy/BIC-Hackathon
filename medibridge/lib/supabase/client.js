"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseCredentials } from "./env";

// One cookie-backed session per browser, so a reload, a new tab and the server
// (proxy.js and every route) all see the same signed-in user. @supabase/ssr
// keeps the session in chunked cookies; nothing here touches localStorage.
let client;

export function createClient() {
  if (typeof window === "undefined") throw new Error("Browser session required.");
  if (!client) {
    const { url, key } = getSupabaseCredentials();
    client = createBrowserClient(url, key, {
      auth: { detectSessionInUrl: false },
      global: {
        // Our own cookies stay off requests to Supabase; the library sends the
        // session in an Authorization header instead.
        fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.any([AbortSignal.timeout(20000), ...(init?.signal ? [init.signal] : [])]), cache: "no-store", credentials: "omit" }),
      },
    });
  }

  return client;
}

export async function authenticatedFetch(path, options = {}) {
  const url = new URL(path, window.location.origin);
  if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) {
    throw new Error("Invalid application endpoint.");
  }
  const { data: { session } } = await createClient().auth.getSession();
  const headers = new Headers(options.headers);
  if (session) headers.set("Authorization", "Bearer " + session.access_token);
  return fetch(url, { ...options, signal: AbortSignal.any([AbortSignal.timeout(90000), ...(options.signal ? [options.signal] : [])]), headers, credentials: "same-origin", cache: "no-store", redirect: "error" });
}

"use client";

import { createClient as supabase } from "@supabase/supabase-js";
import { getSupabaseCredentials } from "./env";

// One ephemeral session per document, including the PKCE verifier.
let client;
export function createClient() {
  if (typeof window === "undefined") throw new Error("Browser session required.");
  if (!client) {
    const { url, key } = getSupabaseCredentials();
    client = supabase(url, key, {
      auth: { persistSession: false, detectSessionInUrl: false, flowType: "pkce" },
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: "no-store", credentials: "omit" }),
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
  return fetch(url, { ...options, headers, credentials: "omit", cache: "no-store", redirect: "error" });
}

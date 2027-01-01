"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseCredentials } from "./env";

export function createClient() {
  const { url, key } = getSupabaseCredentials();

  return createBrowserClient(url, key);
}

"use client";

import { createBrowserClient } from "@supabase/ssr";
import { requireEnvironmentVariable } from "./env";

export function createClient() {
  const url = requireEnvironmentVariable(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );
  const key = requireEnvironmentVariable(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  return createBrowserClient(url, key);
}

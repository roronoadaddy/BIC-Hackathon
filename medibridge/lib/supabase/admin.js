import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { requireEnvironmentVariable } from "./env";

export function createAdminClient() {
  const url = requireEnvironmentVariable(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );
  const serviceRoleKey = requireEnvironmentVariable(
    "SUPABASE_SERVICE_ROLE_KEY",
    process.env.SUPABASE_SERVICE_ROLE_KEY,
  );

  return createSupabaseClient(url, serviceRoleKey, {
    global: {
      fetch: (input, init) => fetch(input, {
        ...init, cache: "no-store", redirect: "error",
        signal: AbortSignal.any([AbortSignal.timeout(20000), ...(init?.signal ? [init.signal] : [])]),
      }),
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

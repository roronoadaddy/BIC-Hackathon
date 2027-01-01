import "server-only";
import { createClient as supabase } from "@supabase/supabase-js";
import { getSupabaseCredentials } from "./env";

// Each API handler verifies the user with auth.getUser() before accessing data.
// Pass the same bearer to PostgREST so database policies run as that user.
export function createClient(request) {
  const { url, key } = getSupabaseCredentials();
  const authorization = request.headers.get("authorization");
  return supabase(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: /^Bearer \S+$/i.test(authorization) ? { Authorization: authorization } : {},
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(20000), cache: "no-store" }),
    },
  });
}

export async function hasPatientRole(client, id) {
  const { data, error } = await client.from("profiles").select("role").eq("id", id).single();
  return !error && data?.role === "patient";
}

import { createClient } from "./client";

export async function readSettings(userId, columns) {
  const { data, error } = await createClient().from("account_settings")
    .select(columns).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveSettings(userId, fields) {
  const { error } = await createClient().from("account_settings")
    .upsert({ user_id: userId, ...fields }, { onConflict: "user_id" });
  if (error) throw error;
}

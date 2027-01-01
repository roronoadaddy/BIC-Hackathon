"use client";

import { useState, useEffect } from "react";
import PasswordUpdateForm from "../../../components/shared/password-update-form";
import { Brand } from "../../../components/ui/primitives";
import { createClient } from "../../../lib/supabase/client";

async function checkInvitation() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  let initialError = "";
  if (error || !user) {
    initialError = "This invitation link is invalid or expired. Ask the admin to send a new invitation.";
  } else {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Could not verify the doctor profile for password setup.", {
        code: profileError.code,
        message: profileError.message,
      });
      initialError = "We could not verify your doctor account. Try again or contact the admin.";
    } else if (profile?.role !== "doctor") {
      initialError = "Open the invitation in a private browser window to set up your doctor account.";
    }
  }

  return initialError;
}

export default function SetPasswordPage() {
  const [error, setError] = useState(null);
  useEffect(() => {
    checkInvitation().then(setError).catch(() => setError("Unable to verify invitation."));
  }, []);
  return (
    <>
      <div className="mb-6"><Brand /></div>
      {error === null ? "Verifying invitation…" :
        <PasswordUpdateForm canSubmit={!error} initialError={error} purpose="invite" />}
    </>
  );
}

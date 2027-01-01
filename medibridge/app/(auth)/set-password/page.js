import { Suspense } from "react";
import { io } from "next/cache";
import PasswordUpdateForm from "../../../components/shared/password-update-form";
import { Brand } from "../../../components/ui/primitives";
import { createClient } from "../../../lib/supabase/server";

async function SetPasswordContent() {
  await io();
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

  return (
    <PasswordUpdateForm
      canSubmit={!initialError}
      initialError={initialError}
      purpose="invite"
    />
  );
}

export const metadata = {
  title: "Set your doctor password",
};

export default function SetPasswordPage() {
  return (
    <>
      <div className="mb-6">
        <Brand />
      </div>
      <Suspense fallback={null}>
        <SetPasswordContent />
      </Suspense>
    </>
  );
}

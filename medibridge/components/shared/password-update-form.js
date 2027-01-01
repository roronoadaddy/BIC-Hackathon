"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";
import { Button, field } from "../ui/primitives";

export default function PasswordUpdateForm({
  canSubmit = true,
  initialError = "",
  purpose = "reset",
}) {
  const isInvitation = purpose === "invite";
  const [feedback, setFeedback] = useState(
    initialError ? { type: "error", message: initialError } : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit || isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");

    if (password.length < 8) {
      setFeedback({ type: "error", message: "Use at least 8 characters for your password." });
      return;
    }

    if (password !== confirmPassword) {
      setFeedback({ type: "error", message: "Passwords do not match." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      setIsComplete(true);
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : isInvitation
              ? "We could not set your password. Ask the admin to send a new invitation."
              : "We could not update your password. Request a new reset link and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isComplete) {
    return (
      <>
        <h1 className="text-[30px] font-extrabold tracking-[-.045em]">
          {isInvitation ? "Your account is ready." : "You are all set."}
        </h1>
        <p
          className="mt-3 rounded-xl border border-line bg-[#d6faf2] p-3 text-sm"
          role="status"
        >
          {isInvitation
            ? "Your doctor password has been set successfully."
            : "Your password has been changed successfully."}
        </p>
        <div className="mt-5">
          <Button href={isInvitation ? "/doctor/dashboard" : "/patient/dashboard"}>
            {isInvitation ? "Open doctor workspace" : "Continue to MediBridge"}
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="mb-5">
        <h1 className="text-[30px] font-extrabold tracking-[-.045em]">
          {isInvitation ? "Set your password" : "Choose a new password"}
        </h1>
        <p className="mt-1 text-muted">
          {isInvitation
            ? "Finish setting up your MediBridge doctor account with a password of at least 8 characters."
            : "Use at least 8 characters for your new password."}
        </p>
      </div>
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-2 font-bold">
          New password
          <input
            autoComplete="new-password"
            className={field}
            disabled={!canSubmit}
            minLength={8}
            name="password"
            required
            type="password"
          />
        </label>
        <label className="grid gap-2 font-bold">
          Confirm new password
          <input
            autoComplete="new-password"
            className={field}
            disabled={!canSubmit}
            minLength={8}
            name="confirmPassword"
            required
            type="password"
          />
        </label>
        {feedback && (
          <p
            className={`rounded-xl border border-line p-3 text-sm ${
              feedback.type === "error" ? "bg-[#ffe2ec]" : "bg-[#d6faf2]"
            }`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        )}
        <Button className="w-full" disabled={!canSubmit || isSubmitting} type="submit">
          {isSubmitting
            ? "Please wait..."
            : isInvitation
              ? "Set password"
              : "Update password"}
        </Button>
      </form>
      {isInvitation ? (
        <p className="mt-5 text-sm text-muted">
          If your invitation link expired, contact the admin to send a new one.
        </p>
      ) : (
        <p className="mt-5">
          <Link className="font-bold text-deep hover:underline" href="/forgot-password">
            Request another reset link
          </Link>
        </p>
      )}
    </>
  );
}

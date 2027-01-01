"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";
import { Button, field } from "../ui/primitives";

export default function PasswordRecoveryForm() {
  const [feedback, setFeedback] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
      });

      if (error) throw error;

      setFeedback({
        type: "success",
        message:
          "If an account exists for that email, password reset instructions will arrive shortly.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "We could not send a reset email. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="mb-5">
        <h1 className="text-[30px] font-extrabold tracking-[-.045em]">
          Reset your password
        </h1>
        <p className="mt-1 text-muted">
          Enter the email address associated with your account.
        </p>
      </div>
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-2 font-bold">
          Email
          <input
            autoComplete="email"
            className={field}
            name="email"
            placeholder="name@example.com"
            required
            type="email"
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
        <Button className="w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Please wait..." : "Send reset link"}
        </Button>
      </form>
      <p className="mt-5 font-bold">
        Remember your password?{" "}
        <Link className="text-deep underline underline-offset-2" href="/login">
          Log in
        </Link>
      </p>
    </>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";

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
      <div className="auth-heading">
        <p className="eyebrow">Account help</p>
        <h1>Reset your password</h1>
        <p>Enter the email address associated with your account.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email
          <input autoComplete="email" name="email" required type="email" />
        </label>
        {feedback && (
          <p
            className={`auth-feedback auth-feedback-${feedback.type}`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        )}
        <button
          className="button button-primary auth-submit"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Please wait..." : "Send reset link"}
        </button>
      </form>
      <p className="auth-switch">
        Remember your password? <Link href="/login">Log in</Link>
      </p>
    </>
  );
}

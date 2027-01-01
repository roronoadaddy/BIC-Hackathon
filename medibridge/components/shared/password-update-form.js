"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";

export default function PasswordUpdateForm({ initialError = "" }) {
  const [feedback, setFeedback] = useState(
    initialError ? { type: "error", message: initialError } : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");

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
            : "We could not update your password. Request a new reset link and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isComplete) {
    return (
      <div className="auth-heading">
        <p className="eyebrow">Password updated</p>
        <h1>You are all set.</h1>
        <p className="auth-feedback auth-feedback-success" role="status">
          Your password has been changed successfully.
        </p>
        <p>
          <Link className="button button-primary" href="/patient/dashboard">
            Continue to MediBridge
          </Link>
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">Secure your account</p>
        <h1>Choose a new password</h1>
        <p>Use at least 8 characters for your new password.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          New password
          <input
            autoComplete="new-password"
            minLength={8}
            name="password"
            required
            type="password"
          />
        </label>
        <label>
          Confirm new password
          <input
            autoComplete="new-password"
            minLength={8}
            name="confirmPassword"
            required
            type="password"
          />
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
          {isSubmitting ? "Please wait..." : "Update password"}
        </button>
      </form>
      <p className="auth-switch">
        <Link href="/forgot-password">Request another reset link</Link>
      </p>
    </>
  );
}

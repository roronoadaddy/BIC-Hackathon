"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

export default function AuthForm({ mode, initialError = "" }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [feedback, setFeedback] = useState(
    initialError ? { type: "error", message: initialError } : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const fullName = String(formData.get("fullName") || "").trim();
    const confirmPassword = String(formData.get("confirmPassword") || "");

    if (isSignup && password !== confirmPassword) {
      setFeedback({ type: "error", message: "Passwords do not match." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const supabase = createClient();

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/patient/dashboard")}`,
          },
        });

        if (error) throw error;

        if (data.session) {
          router.replace("/patient/dashboard");
          router.refresh();
          return;
        }

        setFeedback({
          type: "success",
          message: "Account created. Check your email to confirm your address, then log in.",
        });
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      router.replace("/patient/dashboard");
      router.refresh();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">{isSignup ? "Get started" : "Welcome back"}</p>
        <h1>{isSignup ? "Create your account" : "Log in"}</h1>
        <p>
          {isSignup
            ? "Create an account to start using your MediBridge workspace."
            : "Log in to continue to your MediBridge workspace."}
        </p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {isSignup && (
          <label>
            Full name
            <input
              autoComplete="name"
              name="fullName"
              required
              type="text"
            />
          </label>
        )}
        <label>
          Email
          <input
            autoComplete="email"
            name="email"
            required
            type="email"
          />
        </label>
        <label>
          Password
          <input
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 8 : undefined}
            name="password"
            required
            type="password"
          />
        </label>
        {isSignup && (
          <label>
            Confirm password
            <input
              autoComplete="new-password"
              minLength={8}
              name="confirmPassword"
              required
              type="password"
            />
          </label>
        )}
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
          {isSubmitting
            ? "Please wait..."
            : isSignup
              ? "Create account"
              : "Log in"}
        </button>
      </form>

      <p className="auth-switch">
        {isSignup ? (
          <>
            Already have an account? <Link href="/login">Log in</Link>
          </>
        ) : (
          <>
            New to MediBridge? <Link href="/register">Create an account</Link>
          </>
        )}
      </p>
      {!isSignup && (
        <Link className="auth-forgot" href="/forgot-password">
          Forgot your password?
        </Link>
      )}
    </>
  );
}

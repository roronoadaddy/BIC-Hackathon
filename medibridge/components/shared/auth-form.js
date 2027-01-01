"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import { Button, card, field } from "../ui/primitives";

function getAuthCallbackUrl(destination) {
  const callbackUrl = new URL("/auth/callback", window.location.origin);
  callbackUrl.searchParams.set("next", destination);
  return callbackUrl.toString();
}

export default function AuthForm({ mode, initialError = "" }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [role, setRole] = useState("Patient");
  const [feedback, setFeedback] = useState(
    initialError ? { type: "error", message: initialError } : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleGoogleSignIn() {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const destination =
        isSignup && role === "Doctor"
          ? "/doctor/dashboard"
          : "/patient/dashboard";
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: getAuthCallbackUrl(destination) },
      });

      if (error) throw error;
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Google sign-in could not be started. Please try again.",
      });
      setIsSubmitting(false);
    }
  }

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
      const destination = role === "Doctor" ? "/doctor/dashboard" : "/patient/dashboard";

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, role },
            emailRedirectTo: getAuthCallbackUrl(destination),
          },
        });

        if (error) throw error;

        if (data.session) {
          router.replace(destination);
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
      <div className="mb-5">
        <h1 className="text-[30px] font-extrabold tracking-[-.045em]">
          {isSignup ? "Create your account" : "Log in"}
        </h1>
        <p className="mt-1 text-muted">
          {isSignup
            ? "Create an account to start using your MediBridge workspace."
            : "Log in to continue to your MediBridge workspace."}
        </p>
      </div>

      <form className="grid gap-4" onSubmit={handleSubmit}>
        {isSignup && (
          <fieldset>
            <legend className="mb-2 font-bold">Choose your role</legend>
            <div className="grid grid-cols-2 gap-2">
              {["Patient", "Doctor"].map((option) => (
                <label
                  className={`${card} flex min-h-12 cursor-pointer items-center gap-2 px-3 font-bold has-checked:bg-mist`}
                  key={option}
                >
                  <input
                    checked={role === option}
                    name="role"
                    onChange={() => setRole(option)}
                    type="radio"
                    value={option}
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <Button
          className="w-full"
          disabled={isSubmitting}
          kind="outline"
          onClick={handleGoogleSignIn}
          type="button"
        >
          <span aria-hidden="true" className="text-lg font-extrabold text-[#4285f4]">
            G
          </span>
          {isSubmitting ? "Connecting..." : "Continue with Google"}
        </Button>
        <div
          aria-label="or continue with email"
          className="my-1 flex items-center gap-3 text-xs font-bold text-muted"
        >
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
          <span>or continue with email</span>
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
        </div>
        {isSignup && (
          <label className="grid gap-2 font-bold">
            Full name
            <input
              autoComplete="name"
              className={field}
              name="fullName"
              placeholder="e.g. Anisha Rai"
              required
              type="text"
            />
          </label>
        )}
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
        <label className="grid gap-2 font-bold">
          Password
          <input
            autoComplete={isSignup ? "new-password" : "current-password"}
            className={field}
            minLength={isSignup ? 8 : undefined}
            name="password"
            placeholder={isSignup ? "At least 8 characters" : undefined}
            required
            type="password"
          />
        </label>
        {isSignup && (
          <label className="grid gap-2 font-bold">
            Confirm password
            <input
              autoComplete="new-password"
              className={field}
              minLength={8}
              name="confirmPassword"
              required
              type="password"
            />
          </label>
        )}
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
          {isSubmitting
            ? "Please wait..."
            : isSignup
              ? "Create account"
              : "Log in"}
        </Button>
      </form>

      <p className="mt-5 font-bold">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link className="text-deep hover:underline" href="/login">
              Log in
            </Link>
          </>
        ) : (
          <>
            New to MediBridge?{" "}
            <Link className="text-deep hover:underline" href="/register">
              Create an account
            </Link>
          </>
        )}
      </p>
      {!isSignup && (
        <Link className="mt-3 inline-block font-bold text-deep hover:underline" href="/forgot-password">
          Forgot your password?
        </Link>
      )}
    </>
  );
}

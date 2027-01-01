import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import PasswordUpdateForm from "../../../components/shared/password-update-form";

async function ResetPasswordContent({ searchParams }) {
  const { error } = await searchParams;
  const initialError =
    error === "auth_callback"
      ? "This reset link is invalid or expired. Request a new reset email."
      : "";

  return <PasswordUpdateForm initialError={initialError} />;
}

export default function ResetPasswordPage({ searchParams }) {
  return (
    <section className="auth-card">
      <Link className="brand" href="/">
        <Image src="/logo.svg" alt="" width={34} height={34} />
        MediBridge
      </Link>
      <Suspense fallback={<PasswordUpdateForm />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

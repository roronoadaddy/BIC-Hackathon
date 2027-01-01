import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import AuthForm from "../../../components/shared/auth-form";

async function LoginAuthForm({ searchParams }) {
  const { error } = await searchParams;
  const initialError =
    error === "auth_callback"
      ? "We could not confirm your email link. Please try signing up again."
      : "";

  return <AuthForm initialError={initialError} mode="login" />;
}

export default function LoginPage({ searchParams }) {
  return (
    <section className="auth-card">
      <Link className="brand" href="/">
        <Image src="/logo.svg" alt="" width={34} height={34} />
        MediBridge
      </Link>
      <Suspense fallback={<AuthForm mode="login" />}>
        <LoginAuthForm searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

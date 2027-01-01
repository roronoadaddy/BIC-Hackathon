import { Suspense } from "react";
import AuthForm from "../../../components/shared/auth-form";
import { Brand } from "../../../components/ui/primitives";

async function LoginAuthForm({ searchParams }) {
  const { error } = await searchParams;
  const initialError =
    error === "auth_callback"
      ? "We could not confirm your email link. Please try signing up again."
      : "";

  return <AuthForm initialError={initialError} mode="login" />;
}

export const metadata = {
  title: "Log in",
};

export default function LoginPage({ searchParams }) {
  return (
    <>
      <div className="mb-6">
        <Brand />
      </div>
      <Suspense fallback={<AuthForm mode="login" />}>
        <LoginAuthForm searchParams={searchParams} />
      </Suspense>
    </>
  );
}

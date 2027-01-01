import { Suspense } from "react";
import PasswordUpdateForm from "../../../components/shared/password-update-form";
import { Brand } from "../../../components/ui/primitives";

async function ResetPasswordContent({ searchParams }) {
  const { error } = await searchParams;
  const initialError =
    error === "auth_callback"
      ? "This reset link is invalid or expired. Request a new reset email."
      : "";

  return <PasswordUpdateForm initialError={initialError} />;
}

export const metadata = {
  title: "Choose a new password",
};

export default function ResetPasswordPage({ searchParams }) {
  return (
    <>
      <div className="mb-6">
        <Brand />
      </div>
      <Suspense fallback={<PasswordUpdateForm />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

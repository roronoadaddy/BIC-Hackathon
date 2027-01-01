import { Suspense } from "react";
import PasswordUpdateForm from "../../../components/shared/password-update-form";
import { Brand } from "../../../components/ui/primitives";

async function SetPasswordContent({ searchParams }) {
  const { error } = await searchParams;
  const initialError =
    error === "auth_callback"
      ? "This invitation link is invalid or expired. Ask the admin to send a new invitation."
      : "";

  return <PasswordUpdateForm initialError={initialError} purpose="invite" />;
}

export const metadata = {
  title: "Set your doctor password",
};

export default function SetPasswordPage({ searchParams }) {
  return (
    <>
      <div className="mb-6">
        <Brand />
      </div>
      <Suspense fallback={<PasswordUpdateForm purpose="invite" />}>
        <SetPasswordContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

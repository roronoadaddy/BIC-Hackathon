import PasswordRecoveryForm from "../../../components/shared/password-recovery-form";
import { Brand } from "../../../components/ui/primitives";

export const metadata = {
  title: "Reset your password",
};

export default function ForgotPasswordPage() {
  return (
    <>
      <div className="mb-6">
        <Brand />
      </div>
      <PasswordRecoveryForm />
    </>
  );
}

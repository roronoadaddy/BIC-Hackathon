import AuthForm from "../../../components/shared/auth-form";
import { Brand } from "../../../components/ui/primitives";

export const metadata = {
  title: "Create an account",
};

export default function RegisterPage() {
  return (
    <>
      <div className="mb-6">
        <Brand />
      </div>
      <AuthForm mode="signup" />
    </>
  );
}

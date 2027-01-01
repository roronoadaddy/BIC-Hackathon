import Link from "next/link";
import Image from "next/image";
import PasswordRecoveryForm from "../../../components/shared/password-recovery-form";

export default function ForgotPasswordPage() {
  return (
    <section className="auth-card">
      <Link className="brand" href="/">
        <Image src="/logo.svg" alt="" width={34} height={34} />
        MediBridge
      </Link>
      <PasswordRecoveryForm />
    </section>
  );
}

import Link from "next/link";
import Image from "next/image";
import AuthForm from "../../../components/shared/auth-form";

export default function RegisterPage() {
  return (
    <section className="auth-card">
      <Link className="brand" href="/">
        <Image src="/logo.svg" alt="" width={34} height={34} />
        MediBridge
      </Link>
      <AuthForm mode="signup" />
    </section>
  );
}

import Link from "next/link";
import Image from "next/image";
import PageOverview from "../../../components/shared/page-overview";

export default function ForgotPasswordPage() {
  return (
    <section className="auth-card">
      <Link className="brand" href="/">
        <Image src="/logo.svg" alt="" width={34} height={34} />
        MediBridge
      </Link>
      <PageOverview
        eyebrow="Account help"
        title="Reset your password"
        description="Password recovery is not connected yet. Configure Supabase before enabling account access."
      />
      <Link href="/login">Back to log in</Link>
    </section>
  );
}

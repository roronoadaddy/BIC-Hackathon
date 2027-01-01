import Link from "next/link";
import Image from "next/image";
import PageOverview from "../../../components/shared/page-overview";

export default function RegisterPage() {
  return (
    <section className="auth-card">
      <Link className="brand" href="/">
        <Image src="/logo.svg" alt="" width={34} height={34} />
        MediBridge
      </Link>
      <PageOverview
        eyebrow="Get started"
        title="Create your account"
        description="Registration is not connected yet. Configure Supabase before enabling account access."
      />
      <p>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </section>
  );
}

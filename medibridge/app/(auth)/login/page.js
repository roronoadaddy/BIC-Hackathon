import Link from "next/link";
import Image from "next/image";
import PageOverview from "../../../components/shared/page-overview";

export default function LoginPage() {
  return (
    <section className="auth-card">
      <Link className="brand" href="/">
        <Image src="/logo.svg" alt="" width={34} height={34} />
        MediBridge
      </Link>
      <PageOverview
        eyebrow="Welcome back"
        title="Log in"
        description="Authentication is not connected yet. Configure Supabase before enabling account access."
      />
      <p>
        New to MediBridge? <Link href="/register">Create an account</Link>
      </p>
      <Link href="/forgot-password">Forgot your password?</Link>
    </section>
  );
}

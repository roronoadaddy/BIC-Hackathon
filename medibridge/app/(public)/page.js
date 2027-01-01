import Link from "next/link";
import Image from "next/image";

const features = [
  {
    title: "One place for your care",
    description:
      "Keep reports, prescriptions, appointments, and recovery information together.",
  },
  {
    title: "A clearer care journey",
    description:
      "Give patients and care teams a shared starting point for follow-up and communication.",
  },
  {
    title: "Support when it matters",
    description:
      "Make it easier to find the right care resources and prepare for appointments.",
  },
];

export default function HomePage() {
  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="MediBridge home">
          <Image src="/logo.svg" alt="" width={34} height={34} />
          MediBridge
        </Link>
        <nav className="header-links" aria-label="Main navigation">
          <Link href="/login">Log in</Link>
          <Link className="button button-primary" href="/register">
            Get started
          </Link>
        </nav>
      </header>
      <main className="landing">
        <section className="hero">
          <p className="eyebrow">Care, connected</p>
          <h1>Your health journey, all in one place.</h1>
          <p>
            MediBridge brings patients and care teams together around the
            information that helps make every next step clearer.
          </p>
          <div className="button-row">
            <Link className="button button-primary" href="/register">
              Create an account
            </Link>
            <Link className="button" href="/login">
              I already have an account
            </Link>
          </div>
        </section>
        <section className="feature-grid" aria-label="MediBridge features">
          {features.map((feature) => (
            <article className="feature-card" key={feature.title}>
              <h2>{feature.title}</h2>
              <p>{feature.description}</p>
            </article>
          ))}
        </section>
      </main>
    </>
  );
}

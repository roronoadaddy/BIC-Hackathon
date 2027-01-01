import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-shell">
      <p className="eyebrow">404 - Page not found</p>
      <h1>This page is not available.</h1>
      <Link className="button button-primary" href="/">
        Return to MediBridge
      </Link>
    </main>
  );
}

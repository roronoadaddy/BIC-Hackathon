import { BrandMark } from "../components/ui/icon";

export default function Loading() {
  return (
    <main
      aria-live="polite"
      className="grid min-h-dvh place-content-center gap-3 bg-paper p-6 text-center"
    >
      <div className="mx-auto">
        <BrandMark />
      </div>
      <p className="font-extrabold">Loading your workspace…</p>
      <p className="text-muted">MediBridge demo</p>
    </main>
  );
}

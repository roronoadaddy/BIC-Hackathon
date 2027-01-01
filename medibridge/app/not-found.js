import { Button, card } from "../components/ui/primitives";
import { BrandMark } from "../components/ui/icon";

export const metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 bg-paper p-6 text-center">
      <div className="mx-auto">
        <BrandMark />
      </div>
      <h1 className="text-[30px] font-extrabold tracking-[-.045em]">
        This page is not available.
      </h1>
      <p className={card + " max-w-md p-5 text-muted"}>
        The link may be out of date. Go back to the MediBridge home page to find the demo
        workspaces.
      </p>
      <div className="flex justify-center">
        <Button href="/">Return to MediBridge</Button>
      </div>
    </main>
  );
}

import { Suspense } from "react";
import { connection } from "next/server";
import AppShell from "./app-shell";
import PortalProvider from "../providers/portal-store";
import { todayParts } from "../../lib/utils";

function WorkspaceFallback() {
  return (
    <main className="min-h-dvh bg-paper px-4 py-8">
      <div
        className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-6 font-bold"
        role="status"
      >
        Loading your workspace…
      </div>
    </main>
  );
}

async function RequestTimeRoleShell({ section, children }) {
  // The workspace shows Nepal dates, so it renders per request instead of
  // baking a build-time date into the static shell.
  await connection();

  return (
    <PortalProvider today={todayParts()}>
      <AppShell section={section}>{children}</AppShell>
    </PortalProvider>
  );
}

export default function RoleShell({ section, children }) {
  return (
    <Suspense fallback={<WorkspaceFallback />}>
      <RequestTimeRoleShell section={section}>{children}</RequestTimeRoleShell>
    </Suspense>
  );
}

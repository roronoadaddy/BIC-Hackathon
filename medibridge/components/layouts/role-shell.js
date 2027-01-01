import { connection } from "next/server";
import AppShell from "./app-shell";
import PortalProvider from "../providers/portal-store";
import { todayParts } from "../../lib/utils";

export default async function RoleShell({ section, children }) {
  // The workspace shows Nepal dates, so it renders per request instead of
  // baking a build-time date into the static shell.
  await connection();

  return (
    <PortalProvider today={todayParts()}>
      <AppShell section={section}>{children}</AppShell>
    </PortalProvider>
  );
}

import { connection } from "next/server";
import AppShell from "./app-shell";
import DemoProvider from "../providers/demo-store";
import { todayParts } from "../../lib/utils";

export default async function RoleShell({ section, children }) {
  // The demo data is dated relative to today, so the workspace renders per request
  // instead of baking a build-time date into the static shell.
  await connection();

  return (
    <DemoProvider today={todayParts()}>
      <AppShell section={section}>{children}</AppShell>
    </DemoProvider>
  );
}

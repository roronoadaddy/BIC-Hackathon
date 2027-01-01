import AppShell from "./app-shell";
import PortalProvider from "../providers/portal-store";

export default function RoleShell({ section, children }) {
  return (
    <PortalProvider>
      <AppShell section={section}>{children}</AppShell>
    </PortalProvider>
  );
}

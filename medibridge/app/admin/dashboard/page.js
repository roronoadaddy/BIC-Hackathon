import { Heading } from "../../../components/ui/primitives";
import AdminOverview from "./admin-overview";

export const metadata = {
  title: "Administration",
};

export default function AdminDashboardPage() {
  return (
    <>
      <Heading title="Administration">
        Manage platform users, providers and operations.
      </Heading>
      <AdminOverview />
    </>
  );
}

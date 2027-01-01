import { Heading } from "../../../components/ui/primitives";
import UserList from "./user-list";

export const metadata = {
  title: "Users",
};

export default function AdminUsersPage() {
  return (
    <>
      <Heading title="Users">User management for the platform.</Heading>
      <UserList />
    </>
  );
}

"use client";

import { Badge, Empty, card } from "../../../components/ui/primitives";
import { usePortal } from "../../../components/providers/portal-store";

const roleLabels = {
  patient: "Patient",
  doctor: "Doctor",
  admin: "Admin",
  emergency: "Emergency staff",
};

export default function UserList() {
  const { profiles } = usePortal();
  const users = [...profiles].sort((a, b) =>
    (a.full_name ?? "").localeCompare(b.full_name ?? ""),
  );

  if (users.length === 0) {
    return <Empty>No user profiles found.</Empty>;
  }

  return (
    <div className={`${card} overflow-hidden`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left">
          <thead className="bg-paper text-sm text-muted">
            <tr>
              <th className="px-4 py-3 font-bold" scope="col">Name</th>
              <th className="px-4 py-3 font-bold" scope="col">Role</th>
              <th className="px-4 py-3 font-bold" scope="col">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((profile) => (
              <tr className="border-t border-line" key={profile.id}>
                <td className="px-4 py-3 font-semibold">
                  {profile.full_name || "Unnamed user"}
                </td>
                <td className="px-4 py-3">
                  <Badge>{roleLabels[profile.role] ?? profile.role}</Badge>
                </td>
                <td className="px-4 py-3 text-muted">
                  {profile.created_at
                    ? new Date(profile.created_at).toLocaleDateString()
                    : "Unknown"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

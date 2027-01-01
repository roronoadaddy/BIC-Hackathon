import EmergencyDemo from "../../../features/emergency/emergency-demo";

export const metadata = {
  title: "Emergency dashboard",
};

export default function EmergencyDashboardPage() {
  return (
    <EmergencyDemo
      description="Review demo requests and their status. This workspace is not connected to any dispatch service."
      note="Demo only. MediBridge does not dispatch ambulances. In a real emergency call 102."
      title="Emergency dashboard"
      view="dashboard"
    />
  );
}

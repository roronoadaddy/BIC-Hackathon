import EmergencyDemo from "../../../features/emergency/emergency-demo";

export const metadata = {
  title: "Emergency dashboard",
};

export default function EmergencyDashboardPage() {
  return (
    <EmergencyDemo
      description="Ambulance requests would appear here. This workspace is not connected to any dispatch service."
      note="Demo only. MediBridge does not dispatch ambulances. In a real emergency call 102."
      showForm={false}
      startStage={1}
      title="Emergency dashboard"
    />
  );
}

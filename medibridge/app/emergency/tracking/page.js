import EmergencyDemo from "../../../features/emergency/emergency-demo";

export const metadata = {
  title: "Tracking",
};

export default function EmergencyTrackingPage() {
  return (
    <EmergencyDemo
      description="See what a finished sample request looks like. No vehicle is tracked."
      note="Demo only. Live tracking is not connected. In a real emergency call 102."
      showForm={false}
      startStage={3}
      title="Tracking"
    />
  );
}

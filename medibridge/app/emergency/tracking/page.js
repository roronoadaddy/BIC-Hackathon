import EmergencyDemo from "../../../features/emergency/emergency-demo";

export const metadata = {
  title: "Tracking",
};

export default function EmergencyTrackingPage() {
  return (
    <EmergencyDemo
      description="Track the status of demo requests. No vehicle is tracked."
      note="Demo only. Live tracking is not connected. In a real emergency call 102."
      title="Tracking"
      view="tracking"
    />
  );
}

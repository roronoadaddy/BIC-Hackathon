import EmergencyDemo from "../../../features/emergency/emergency-demo";

export const metadata = {
  title: "Requests",
};

export default function EmergencyRequestsPage() {
  return (
    <EmergencyDemo
      description="Walk through the sample request that a dispatch desk would receive."
      note="Demo only. Anything you enter stays in this browser tab and is never sent."
      title="Requests"
    />
  );
}

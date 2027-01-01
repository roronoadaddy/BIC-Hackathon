import EmergencyDemo from "../../../features/emergency/emergency-demo";

export const metadata = {
  title: "Requests",
};

export default function EmergencyRequestsPage() {
  return (
    <EmergencyDemo
      description="Review requests received by the dispatch desk."
      note="Demo only. Requests are saved for staff review, but no ambulance is dispatched."
      title="Requests"
      view="requests"
    />
  );
}

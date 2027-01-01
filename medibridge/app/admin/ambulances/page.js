import { Heading } from "../../../components/ui/primitives";
import AmbulanceFleet from "./ambulance-fleet";
import AmbulanceBookings from "./ambulance-bookings";

export const metadata = {
  title: "Ambulances",
};

export default function AdminAmbulancesPage() {
  return (
    <>
      <Heading title="Ambulances">
        Add the vehicles patients can book, keep each base location current, switch a
        vehicle off when it is not taking calls, and close the bookings that come in.
      </Heading>
      <AmbulanceFleet />
      <div className="mt-8 border-t border-line pt-6">
        <AmbulanceBookings />
      </div>
    </>
  );
}

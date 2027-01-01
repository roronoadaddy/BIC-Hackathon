import { handleVisit } from "../../../../lib/booking-server";

export function POST(request) {
  return handleVisit(request, "options");
}

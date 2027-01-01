import { handleVisit } from "../../../../lib/booking-server";

export async function POST(request) {
  return handleVisit(request, "recommend");
}

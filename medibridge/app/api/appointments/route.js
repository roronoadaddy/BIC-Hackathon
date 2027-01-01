export async function GET() {
  return Response.json(
    { error: "Appointments are not configured yet." },
    { status: 501 },
  );
}

export async function POST() {
  return Response.json(
    { error: "Appointment creation is not configured yet." },
    { status: 501 },
  );
}

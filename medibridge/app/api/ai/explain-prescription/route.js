export async function POST() {
  return Response.json(
    { error: "Prescription explanations are not configured yet." },
    { status: 501 },
  );
}

export async function POST() {
  return Response.json(
    { error: "Doctor recommendations are not configured yet." },
    { status: 501 },
  );
}

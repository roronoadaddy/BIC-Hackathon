export async function POST() {
  return Response.json(
    { error: "Report analysis is not configured yet." },
    { status: 501 },
  );
}

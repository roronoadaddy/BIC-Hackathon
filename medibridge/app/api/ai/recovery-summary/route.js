export async function POST() {
  return Response.json(
    { error: "Recovery summaries are not configured yet." },
    { status: 501 },
  );
}

import { NextResponse } from "next/server";

export function POST(request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return new Response(null, { status: 403 });
  }

  const action = request.headers.get("x-medibridge-clear");
  const response = new NextResponse(null, { status: 204 });
  if (action === "cache") {
    response.headers.set("Clear-Site-Data", '"cache"');
  } else if (action === "cookies") {
    for (const { name } of request.cookies.getAll()) {
      response.cookies.set(name, "", { path: "/", maxAge: 0, secure: request.nextUrl.protocol === "https:" });
    }
  } else {
    return new Response(null, { status: 400 });
  }
  return response;
}

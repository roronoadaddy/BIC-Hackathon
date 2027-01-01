// Next can normalize a loopback URL to localhost. Compare the browser origin
// with the incoming authority, including the port, before accepting POST data.
export function sameOrigin(request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  const origin = request.headers.get("origin");
  if (origin !== `${url.protocol}//${host}`) return false;
  return origin === url.origin || (url.hostname === "localhost" &&
    ["127.0.0.1", "[::1]"].some((loopback) =>
      host === loopback + (url.port ? ":" + url.port : "")));
}

export class RequestError extends Error {
  constructor(status) {
    super(status === 413 ? "Request too large." : "Invalid request.");
    this.status = status;
  }
}

// Limit the actual bytes read even if Content-Length is missing. Use the same
// check for multipart uploads and JSON before invoking the body parser.
async function readBody(request, limit, type) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.split(";")[0].trim().toLowerCase() !== type) throw new RequestError(415);
  if (Number(request.headers.get("content-length")) > limit) throw new RequestError(413);
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError(400);
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        void reader.cancel().catch(() => {});
        throw new RequestError(413);
      }
      chunks.push(value);
    }
    const body = new Response(new Blob(chunks), { headers: { "Content-Type": contentType } });
    return type === "application/json" ? await body.json() : await body.formData();
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(400);
  } finally {
    reader.releaseLock();
  }
}

export function readJson(request, limit) {
  return readBody(request, limit, "application/json");
}

export function readForm(request, limit) {
  return readBody(request, limit, "multipart/form-data");
}

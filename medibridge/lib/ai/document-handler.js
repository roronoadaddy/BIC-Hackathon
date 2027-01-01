import { createClient } from "../supabase/server";
import { explainDocument, httpError } from "./explain";
import { documentFileError, documentMimeType, matchesDocumentSignature, MAX_DOCUMENT_BYTES } from "./document-upload";

const MAX_REQUEST_BYTES = MAX_DOCUMENT_BYTES + 64 * 1024;

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function readForm(request) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    throw httpError(415, "Send the document as a file upload.");
  }
  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) {
    throw httpError(413, "Choose a PDF, JPG or PNG up to 10 MB.");
  }
  const reader = request.body?.getReader();
  if (!reader) throw httpError(400, "Choose a document first.");
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_REQUEST_BYTES) {
        await reader.cancel();
        throw httpError(413, "Choose a PDF, JPG or PNG up to 10 MB.");
      }
      chunks.push(value);
    }
    return await new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": request.headers.get("content-type") },
    }).formData();
  } catch (error) {
    if (error.status === 413) throw error;
    throw httpError(400, "We could not read the upload. Please select the file again.");
  } finally {
    reader.releaseLock();
  }
}

export async function handleDocumentExplanation(request, kind) {
  // Verify the signed-in user and the submitting origin before reading a file.
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Upload documents from the MediBridge page." }, 403);
  }
  try {
    let user;
    try {
      const supabase = await createClient();
      const result = await supabase.auth.getUser();
      user = result.data?.user;
      if (result.error || !user) return json({ error: "Sign in to analyze an uploaded document. Fictional samples remain available." }, 401);
    } catch {
      return json({ error: "We could not verify your session. Try again shortly." }, 503);
    }

    const form = await readForm(request);
    if (form.get("consent") !== "true") {
      return json({ error: "Confirm that this fictional document may be sent to Google Gemini." }, 400);
    }
    const files = form.getAll("file");
    if (files.length !== 1) return json({ error: "Upload one document at a time." }, 400);
    const file = files[0];
    const fileError = documentFileError(file);
    if (fileError) return json({ error: fileError }, file?.size > MAX_DOCUMENT_BYTES ? 413 : 400);
    const mimeType = documentMimeType(file);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!matchesDocumentSignature(bytes, mimeType)) {
      return json({ error: "The file contents do not match its type. Choose a valid PDF, JPG or PNG." }, 415);
    }
    const explanation = await explainDocument({ kind, bytes, mimeType, signal: request.signal });
    return json({ explanation, kind, source: "gemini" });
  } catch (error) {
    // Never return or log raw provider errors, document contents or credentials.
    const status = [400, 413, 415, 429, 502, 503, 504].includes(error.status) ? error.status : 500;
    return json({ error: status === 500 ? "We could not explain this document. Please try again." : error.message }, status);
  }
}

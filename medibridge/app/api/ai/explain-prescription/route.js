import { handleDocumentExplanation } from "../../../../lib/ai/document-handler";

export const maxDuration = 60;

export async function POST(request) {
  return handleDocumentExplanation(request, "prescription");
}

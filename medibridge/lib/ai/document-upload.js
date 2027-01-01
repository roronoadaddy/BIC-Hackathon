// Shared upload rules. This module contains no provider credentials or SDK code.
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png";

const MIME_FOR_EXTENSION = {
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
};

export function documentMimeType(file) {
  return MIME_FOR_EXTENSION[file.name?.split(".").at(-1)?.toLowerCase()] ?? null;
}

export function documentFileError(file) {
  if (!file || typeof file.arrayBuffer !== "function") return "Choose a document first.";
  if (!file.size) return "This file is empty. Choose a readable document.";
  if (file.size > MAX_DOCUMENT_BYTES) return "Choose a PDF, JPG or PNG up to 10 MB.";
  const expected = documentMimeType(file);
  if (!expected || (file.type && file.type !== expected)) return "Choose a PDF, JPG or PNG with a matching file type.";
  return "";
}

export function matchesDocumentSignature(bytes, mimeType) {
  const expected = mimeType === "application/pdf" ? [0x25, 0x50, 0x44, 0x46, 0x2d]
    : mimeType === "image/png" ? [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    : mimeType === "image/jpeg" ? [0xff, 0xd8, 0xff] : null;
  return Boolean(expected?.every((byte, index) => bytes[index] === byte));
}

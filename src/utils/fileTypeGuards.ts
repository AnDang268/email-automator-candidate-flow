/**
 * File type guard utilities
 * Provides robust detection for common file types where the browser may
 * omit or vary the MIME type (e.g., Windows sometimes leaves File.type empty).
 */

/**
 * Returns true if the file is a PDF, checking both MIME type and extension
 * in a case-insensitive way. Works even when `file.type` is empty.
 */
export function isPDFFile(file: File | null | undefined): boolean {
  if (!file) return false;
  const type = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();
  // Accept common PDF MIME types and any name ending in .pdf (case-insensitive)
  return type.includes("pdf") || name.endsWith(".pdf");
}

/**
 * Returns a lowercase file extension including the leading dot, or an empty string.
 */
export function getFileExtension(file: File | null | undefined): string {
  if (!file?.name) return "";
  const idx = file.name.lastIndexOf(".");
  return idx >= 0 ? file.name.substring(idx).toLowerCase() : "";
}


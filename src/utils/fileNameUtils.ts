// Utility for safely sanitizing filenames without using control-character regexes
// Avoids ESLint no-control-regex by operating on character codes

export function sanitizeFilename(originalName: string): string {
  if (!originalName) return "file";

  let sanitized = "";
  for (const ch of originalName) {
    const code = ch.charCodeAt(0);
    const isControl = code >= 0 && code < 32;
    const isForbidden =
      ch === "<" ||
      ch === ">" ||
      ch === ":" ||
      ch === '"' ||
      ch === "/" ||
      ch === "\\" ||
      ch === "|" ||
      ch === "?" ||
      ch === "*";
    sanitized += isControl || isForbidden ? "_" : ch;
  }

  // Windows does not allow trailing dots or spaces in filenames
  sanitized = sanitized.replace(/[. ]+$/g, "");

  // Provide a default if everything was stripped
  if (!sanitized) return "file";

  return sanitized;
}

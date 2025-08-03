// Utility for mapping and validating candidate source codes

// List of valid candidate source codes (from candidate_sources table)
export const VALID_CANDIDATE_SOURCES = [
  "WEBSITE",
  "LINKEDIN",
  "FACEBOOK",
  "REFERRAL",
  "JOB_BOARD",
  "RECRUITER",
  "EVENT",
  "OTHER",
  "google_drive",
  "google_drive_ai",
  "import",
  "pdf_fallback",
  "cv_upload",
  "enhanced_import",
  "CV_UPLOAD",
];

// Map input source to a valid code, fallback to default if not valid
export function mapToValidCandidateSource(
  input?: string | null,
  fallback: string = "import",
): string {
  if (!input) return fallback;
  // Case-insensitive match
  const found = VALID_CANDIDATE_SOURCES.find(
    (code) => code.toLowerCase() === input.toLowerCase(),
  );
  return found || fallback;
}

// Utility for mapping and validating candidate source codes
import CandidateSourceService from "./candidateSourceService";

// Legacy function - now uses dynamic loading from database
export async function mapToValidCandidateSource(
  input?: string | null,
  fallback: string = "OTHER",
): Promise<string> {
  return await CandidateSourceService.getValidSourceCode(
    input ?? undefined,
    fallback,
  );
}

// Get default source for imports
export async function getDefaultImportSource(): Promise<string> {
  return await CandidateSourceService.getDefaultImportSource();
}

import { supabase } from "@/integrations/supabase/client";
import { VietnameseCVData } from "./vietnameseCVExtractor";

export interface DuplicateMatch {
  type: "exact" | "high_similarity" | "medium_similarity" | "low_similarity";
  score: number; // 0-1
  reason: string;
  existingCandidate?: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
  };
  existingDocument?: {
    id: string;
    candidate_id: string;
    file_name: string;
    content: string;
  };
  matchedFields: string[];
}

export interface DuplicateResult {
  isDuplicate: boolean;
  matches: DuplicateMatch[];
  recommendation: "block" | "merge" | "create_new" | "manual_review";
  confidence: number;
}

export class SmartDuplicateDetectionService {
  /**
   * Comprehensive duplicate detection với exact matching ưu tiên
   */
  static async detectDuplicates(
    candidateData: VietnameseCVData,
    extractedText: string,
    fileName: string,
  ): Promise<DuplicateResult> {
    const matches: DuplicateMatch[] = [];

    try {
      console.log("🔍 Starting smart duplicate detection...");

      // 1. EXACT MATCHING (Highest Priority)
      const exactMatches = await this.exactMatchDetection(
        candidateData,
        extractedText,
        fileName,
      );
      matches.push(...exactMatches);

      // 2. HIGH SIMILARITY DETECTION (if no exact matches)
      if (exactMatches.length === 0) {
        const similarityMatches = await this.similarityBasedDetection(
          candidateData,
          extractedText,
        );
        matches.push(...similarityMatches);
      }

      // 3. DETERMINE RECOMMENDATION
      const result = this.analyzeMatches(matches);

      console.log(
        `🔍 Duplicate detection completed: ${matches.length} matches, recommendation: ${result.recommendation}`,
      );
      return result;
    } catch (error) {
      console.error("❌ Error in duplicate detection:", error);
      return {
        isDuplicate: false,
        matches: [],
        recommendation: "create_new",
        confidence: 0,
      };
    }
  }

  /**
   * EXACT MATCHING - Phone, Email, Document Hash
   */
  private static async exactMatchDetection(
    candidateData: VietnameseCVData,
    extractedText: string,
    fileName: string,
  ): Promise<DuplicateMatch[]> {
    const matches: DuplicateMatch[] = [];

    // 1. Exact Email Match
    if (candidateData.email && candidateData.email.includes("@")) {
      const { data: emailMatch } = await supabase
        .from("candidates")
        .select("id, full_name, email, phone")
        .eq("email", candidateData.email.toLowerCase())
        .limit(1);

      if (emailMatch && emailMatch.length > 0) {
        matches.push({
          type: "exact",
          score: 1.0,
          reason: `Email trùng khớp hoàn toàn: ${candidateData.email}`,
          existingCandidate: emailMatch[0],
          matchedFields: ["email"],
        });
      }
    }

    // 2. Exact Phone Match
    if (candidateData.phone) {
      const cleanPhone = candidateData.phone.replace(/[^\d]/g, "");
      if (cleanPhone.length >= 10) {
        const { data: phoneMatch } = await supabase
          .from("candidates")
          .select("id, full_name, email, phone")
          .eq("phone", candidateData.phone)
          .limit(1);

        if (phoneMatch && phoneMatch.length > 0) {
          matches.push({
            type: "exact",
            score: 1.0,
            reason: `Số điện thoại trùng khớp hoàn toàn: ${candidateData.phone}`,
            existingCandidate: phoneMatch[0],
            matchedFields: ["phone"],
          });
        }
      }
    }

    // 3. Document Content Hash Match (Exact Text)
    if (extractedText && extractedText.length > 100) {
      const textHash = this.generateTextHash(extractedText);
      const textPreview = extractedText.substring(0, 500);

      const { data: contentMatches } = await supabase
        .from("documents")
        .select("id, candidate_id, file_name, content")
        .not("content", "is", null)
        .limit(50);

      if (contentMatches) {
        for (const doc of contentMatches) {
          if (doc.content && doc.file_name !== fileName) {
            const existingHash = this.generateTextHash(doc.content);

            // Exact hash match
            if (textHash === existingHash) {
              matches.push({
                type: "exact",
                score: 1.0,
                reason: `Nội dung CV trùng khớp hoàn toàn với file: ${doc.file_name}`,
                existingDocument: doc,
                matchedFields: ["document_hash"],
              });
            }

            // High text similarity (95%+)
            const similarity = this.calculateAdvancedSimilarity(
              textPreview,
              doc.content.substring(0, 500),
            );
            if (similarity >= 0.95) {
              matches.push({
                type: "exact",
                score: similarity,
                reason: `Nội dung CV tương đồng cao (${Math.round(similarity * 100)}%) với file: ${doc.file_name}`,
                existingDocument: doc,
                matchedFields: ["document_content"],
              });
            }
          }
        }
      }
    }

    return matches;
  }

  /**
   * SIMILARITY-BASED DETECTION
   * ⚠️ DISABLED: Fuzzy matching causes too many false positives
   * - "Nguyễn Văn A" vs "Nguyễn Văn Anh" = 85% similar → Wrong!
   * - Only use EXACT matching now (in exactMatchDetection method)
   */
  private static async similarityBasedDetection(
    candidateData: VietnameseCVData,
    extractedText: string,
  ): Promise<DuplicateMatch[]> {
    // ✅ DISABLED FOR SAFETY - Return empty array
    console.warn("⚠️ Fuzzy matching disabled to prevent false positives");
    console.log(
      "ℹ️ Only EXACT matching (email, phone, document hash) will be used",
    );
    console.log("ℹ️ Candidate data:", {
      name: candidateData.full_name,
      email: candidateData.email,
      phone: candidateData.phone,
    });

    // Return empty - rely on exact matching only
    return [];

    /* ❌ DISABLED CODE - DO NOT USE

    Issue: Levenshtein distance is too loose
    - 80% name similarity + 70% phone similarity = false positive
    - "Nguyễn Văn A" matches "Nguyễn Văn Anh" (only 2 chars different)
    - Causes legitimate new candidates to be rejected as duplicates

    Original code preserved for reference:

    const matches: DuplicateMatch[] = [];

    // 1. Name + Phone Combination
    if (candidateData.full_name && candidateData.phone) {
      const nameTokens = candidateData.full_name.toLowerCase().split(" ");
      const { data: nameMatches } = await supabase
        .from("candidates")
        .select("id, full_name, email, phone")
        .not("phone", "is", null)
        .limit(100);

      if (nameMatches) {
        for (const candidate of nameMatches) {
          const nameScore = this.calculateNameSimilarity(
            candidateData.full_name,
            candidate.full_name,
          );
          const phoneScore = this.calculatePhoneSimilarity(
            candidateData.phone,
            candidate.phone,
          );

          if (nameScore >= 0.8 && phoneScore >= 0.7) {
            const combinedScore = (nameScore + phoneScore) / 2;
            matches.push({
              type:
                combinedScore >= 0.9 ? "high_similarity" : "medium_similarity",
              score: combinedScore,
              reason: `Tên và SĐT tương đồng cao: ${candidate.full_name} (${Math.round(combinedScore * 100)}%)`,
              existingCandidate: candidate,
              matchedFields: ["name", "phone"],
            });
          }
        }
      }
    }

    // 2. Content Similarity (70-95%)
    if (extractedText && extractedText.length > 200) {
      const { data: documents } = await supabase
        .from("documents")
        .select("id, candidate_id, file_name, content")
        .not("content", "is", null)
        .limit(50);

      if (documents) {
        for (const doc of documents) {
          if (doc.content) {
            const similarity = this.calculateAdvancedSimilarity(
              extractedText,
              doc.content,
            );

            if (similarity >= 0.7 && similarity < 0.95) {
              const type =
                similarity >= 0.85 ? "high_similarity" : "medium_similarity";
              matches.push({
                type,
                score: similarity,
                reason: `Nội dung tương đồng ${Math.round(similarity * 100)}% với file: ${doc.file_name}`,
                existingDocument: doc,
                matchedFields: ["document_similarity"],
              });
            }
          }
        }
      }
    }

    return matches;
    */
  }

  /**
   * Generate simple text hash for exact matching
   */
  private static generateTextHash(text: string): string {
    const cleanText = text.replace(/\s+/g, " ").trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < cleanText.length; i++) {
      const char = cleanText.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString();
  }

  /**
   * Advanced similarity calculation (Jaccard + Cosine similarity)
   */
  private static calculateAdvancedSimilarity(
    text1: string,
    text2: string,
  ): number {
    const words1 = new Set(
      text1
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2),
    );
    const words2 = new Set(
      text2
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2),
    );

    // Jaccard similarity
    const intersection = new Set([...words1].filter((w) => words2.has(w)));
    const union = new Set([...words1, ...words2]);
    const jaccard = union.size > 0 ? intersection.size / union.size : 0;

    // Length similarity bonus
    const lengthRatio =
      Math.min(text1.length, text2.length) /
      Math.max(text1.length, text2.length);

    return jaccard * 0.8 + lengthRatio * 0.2;
  }

  /**
   * Name similarity calculation
   */
  private static calculateNameSimilarity(name1: string, name2: string): number {
    const tokens1 = name1
      .toLowerCase()
      .split(" ")
      .filter((t) => t.length > 1);
    const tokens2 = name2
      .toLowerCase()
      .split(" ")
      .filter((t) => t.length > 1);

    let matches = 0;
    for (const token1 of tokens1) {
      for (const token2 of tokens2) {
        if (
          token1 === token2 ||
          this.levenshteinDistance(token1, token2) <= 1
        ) {
          matches++;
          break;
        }
      }
    }

    return matches / Math.max(tokens1.length, tokens2.length);
  }

  /**
   * Phone similarity calculation
   */
  private static calculatePhoneSimilarity(
    phone1: string,
    phone2: string,
  ): number {
    const clean1 = phone1?.replace(/[^\d]/g, "") || "";
    const clean2 = phone2?.replace(/[^\d]/g, "") || "";

    if (clean1.length < 10 || clean2.length < 10) return 0;

    // Check if phones are exactly the same
    if (clean1 === clean2) return 1.0;

    // Check if one contains the other (different formats)
    if (clean1.includes(clean2) || clean2.includes(clean1)) return 0.9;

    // Check last 9 digits (skip country code)
    const suffix1 = clean1.slice(-9);
    const suffix2 = clean2.slice(-9);

    return suffix1 === suffix2 ? 0.8 : 0;
  }

  /**
   * Levenshtein distance for string similarity
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1)
      .fill(null)
      .map(() => Array(str1.length + 1).fill(null));

    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const substitutionCost = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1, // deletion
          matrix[j - 1][i] + 1, // insertion
          matrix[j - 1][i - 1] + substitutionCost, // substitution
        );
      }
    }

    return matrix[str2.length][str1.length];
  }

  /**
   * Analyze matches and determine recommendation
   */
  private static analyzeMatches(matches: DuplicateMatch[]): DuplicateResult {
    if (matches.length === 0) {
      return {
        isDuplicate: false,
        matches: [],
        recommendation: "create_new",
        confidence: 1.0,
      };
    }

    // Check for exact matches
    const exactMatches = matches.filter((m) => m.type === "exact");
    if (exactMatches.length > 0) {
      return {
        isDuplicate: true,
        matches,
        recommendation: "block",
        confidence: 1.0,
      };
    }

    // Check for high similarity
    const highSimilarity = matches.filter((m) => m.type === "high_similarity");
    if (highSimilarity.length > 0) {
      const maxScore = Math.max(...highSimilarity.map((m) => m.score));
      return {
        isDuplicate: true,
        matches,
        recommendation: maxScore >= 0.9 ? "manual_review" : "merge",
        confidence: maxScore,
      };
    }

    // Medium similarity
    const mediumSimilarity = matches.filter(
      (m) => m.type === "medium_similarity",
    );
    if (mediumSimilarity.length > 0) {
      return {
        isDuplicate: true,
        matches,
        recommendation: "manual_review",
        confidence: Math.max(...mediumSimilarity.map((m) => m.score)),
      };
    }

    return {
      isDuplicate: false,
      matches,
      recommendation: "create_new",
      confidence: 0.8,
    };
  }
}

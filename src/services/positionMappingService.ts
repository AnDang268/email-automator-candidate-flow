/**
 * 🎯 Position Mapping Service
 *
 * Maps AI-extracted position từ CV với positions có trong database
 * Sử dụng fuzzy matching và keyword matching để tìm position phù hợp nhất
 */

import { BaseService } from "./core/BaseService";
import { supabase } from "@/integrations/supabase/client";
import type { ServiceResult } from "./core/interfaces";

interface Position {
  id: string;
  position_code: string;
  position_name: string;
  description?: string;
  requirements?: string;
  status: string;
}

interface PositionMappingResult {
  matched_position: Position | null;
  confidence_score: number;
  matching_method: "exact" | "fuzzy" | "keyword" | "none";
  original_text: string;
}

export class PositionMappingService extends BaseService {
  constructor() {
    super("PositionMappingService");
  }

  /**
   * 🎯 Map AI-extracted position với positions trong database
   */
  async mapExtractedPosition(
    extractedPosition: string,
  ): Promise<ServiceResult<PositionMappingResult>> {
    return this.execute(
      async () => {
        if (!extractedPosition || extractedPosition.trim().length === 0) {
          return {
            matched_position: null,
            confidence_score: 0,
            matching_method: "none" as const,
            original_text: extractedPosition || "",
          };
        }

        // Lấy tất cả active positions từ database
        const { data: positions, error } = await supabase
          .from("positions")
          .select(
            "id, position_code, position_name, description, requirements, status",
          )
          .eq("status", "active")
          .order("priority", { ascending: true });

        if (error) {
          throw new Error(`Failed to fetch positions: ${error.message}`);
        }

        if (!positions || positions.length === 0) {
          return {
            matched_position: null,
            confidence_score: 0,
            matching_method: "none" as const,
            original_text: extractedPosition,
          };
        }

        const cleanExtracted = this.cleanPositionText(extractedPosition);

        // 1. Exact matching (cao nhất)
        const exactMatch = this.findExactMatch(cleanExtracted, positions);
        if (exactMatch) {
          return {
            matched_position: exactMatch,
            confidence_score: 1.0,
            matching_method: "exact",
            original_text: extractedPosition,
          };
        }

        // 2. Fuzzy matching (trung bình)
        const fuzzyMatch = this.findFuzzyMatch(cleanExtracted, positions);
        if (fuzzyMatch.position && fuzzyMatch.score >= 0.7) {
          return {
            matched_position: fuzzyMatch.position,
            confidence_score: fuzzyMatch.score,
            matching_method: "fuzzy",
            original_text: extractedPosition,
          };
        }

        // 3. Keyword matching (thấp nhất)
        const keywordMatch = this.findKeywordMatch(cleanExtracted, positions);
        if (keywordMatch.position && keywordMatch.score >= 0.5) {
          return {
            matched_position: keywordMatch.position,
            confidence_score: keywordMatch.score,
            matching_method: "keyword",
            original_text: extractedPosition,
          };
        }

        // Không tìm thấy match
        return {
          matched_position: null,
          confidence_score: 0,
          matching_method: "none",
          original_text: extractedPosition,
        };
      },
      "mapExtractedPosition",
      { extractedPosition },
    );
  }

  /**
   * 🧹 Clean position text để matching tốt hơn
   */
  private cleanPositionText(text: string): string {
    return (
      text
        .toLowerCase()
        .trim()
        // Remove common prefixes/suffixes
        .replace(
          /^(vị trí|position|job|work as|làm|tuyển dụng|ứng tuyển)\s*/gi,
          "",
        )
        .replace(/\s*(position|job|role|work)$/gi, "")
        // Normalize Vietnamese
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Remove accents
        // Remove extra spaces
        .replace(/\s+/g, " ")
        .trim()
    );
  }

  /**
   * 🎯 Exact matching
   */
  private findExactMatch(
    cleanText: string,
    positions: Position[],
  ): Position | null {
    const cleanTextLower = cleanText.toLowerCase();

    for (const position of positions) {
      const cleanPositionName = this.cleanPositionText(position.position_name);

      if (cleanTextLower === cleanPositionName.toLowerCase()) {
        return position;
      }

      // Also check position_code
      if (cleanTextLower === position.position_code.toLowerCase()) {
        return position;
      }
    }

    return null;
  }

  /**
   * 🔍 Fuzzy matching using Levenshtein distance
   */
  private findFuzzyMatch(
    cleanText: string,
    positions: Position[],
  ): { position: Position | null; score: number } {
    let bestMatch: Position | null = null;
    let bestScore = 0;

    for (const position of positions) {
      const cleanPositionName = this.cleanPositionText(position.position_name);
      const similarity = this.calculateSimilarity(cleanText, cleanPositionName);

      if (similarity > bestScore) {
        bestScore = similarity;
        bestMatch = position;
      }
    }

    return { position: bestMatch, score: bestScore };
  }

  /**
   * 🔑 Keyword matching
   */
  private findKeywordMatch(
    cleanText: string,
    positions: Position[],
  ): { position: Position | null; score: number } {
    const extractKeywords = (text: string): string[] => {
      return text
        .toLowerCase()
        .split(/\s+/)
        .filter((word) => word.length > 2) // Skip short words
        .filter(
          (word) =>
            ![
              "and",
              "or",
              "the",
              "for",
              "with",
              "của",
              "và",
              "cho",
              "với",
            ].includes(word),
        );
    };

    const textKeywords = extractKeywords(cleanText);
    let bestMatch: Position | null = null;
    let bestScore = 0;

    for (const position of positions) {
      const positionText = `${position.position_name} ${position.description || ""} ${position.requirements || ""}`;
      const positionKeywords = extractKeywords(
        this.cleanPositionText(positionText),
      );

      const matchingKeywords = textKeywords.filter((keyword) =>
        positionKeywords.some(
          (posKeyword) =>
            posKeyword.includes(keyword) || keyword.includes(posKeyword),
        ),
      );

      const score =
        textKeywords.length > 0
          ? matchingKeywords.length / textKeywords.length
          : 0;

      if (score > bestScore) {
        bestScore = score;
        bestMatch = position;
      }
    }

    return { position: bestMatch, score: bestScore };
  }

  /**
   * 📏 Calculate similarity between two strings (Levenshtein-based)
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * 📐 Levenshtein distance algorithm
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1)
      .fill(null)
      .map(() => Array(str1.length + 1).fill(null));

    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const substitutionCost = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1, // insertion
          matrix[j - 1][i] + 1, // deletion
          matrix[j - 1][i - 1] + substitutionCost, // substitution
        );
      }
    }

    return matrix[str2.length][str1.length];
  }

  /**
   * 📋 Get all active positions for dropdown
   */
  async getAllActivePositions(): Promise<ServiceResult<Position[]>> {
    return this.execute(async () => {
      const { data: positions, error } = await supabase
        .from("positions")
        .select(
          "id, position_code, position_name, description, requirements, status",
        )
        .eq("status", "active")
        .order("priority", { ascending: true })
        .order("position_name", { ascending: true });

      if (error) {
        throw new Error(`Failed to fetch positions: ${error.message}`);
      }

      return positions || [];
    }, "getAllActivePositions");
  }
}

// Export singleton instance
export const positionMappingService = new PositionMappingService();

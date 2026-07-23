/**
 * 🔬 PDF EXTRACTION COMPARISON SERVICE
 *
 * So sánh hiệu suất giữa JSON extraction vs Binary extraction
 * Chứng minh tại sao JSON approach tốt hơn
 */

import { JSONPDFExtractor } from "./jsonPDFExtractor";
import { EnhancedPDFTextExtractor } from "./enhancedPDFTextExtractor";
import { VietnameseCVExtractor } from "./vietnameseCVExtractor";

export interface ExtractionBenchmark {
  method: string;
  success: boolean;
  extractionTime: number;
  textLength: number;
  confidence: number;
  candidateInfo: {
    name?: string;
    email?: string;
    phone?: string;
    hasAddress: boolean;
    hasSkills: boolean;
  };
  memoryUsage?: number;
  errors: string[];
  details: Record<string, unknown> | null;
}

export interface ComparisonResult {
  file: {
    name: string;
    size: number;
    type: string;
  };
  benchmarks: ExtractionBenchmark[];
  winner: string;
  improvements: {
    speedup: string;
    accuracyGain: string;
    memoryEfficiency: string;
  };
  recommendations: string[];
  summary: string;
}

export class PDFExtractionComparison {
  /**
   * 🏁 BENCHMARK COMPARISON
   * So sánh tất cả methods extraction
   */
  static async benchmarkExtractionMethods(
    file: File,
  ): Promise<ComparisonResult> {
    console.log(`🔬 Starting extraction benchmark for: ${file.name}`);

    const benchmarks: ExtractionBenchmark[] = [];

    // Test 1: JSON PDF Extraction
    benchmarks.push(await this.benchmarkJSONExtraction(file));

    // Test 2: Enhanced Binary Extraction
    benchmarks.push(await this.benchmarkBinaryExtraction(file));

    // Test 3: Legacy Text Extraction (for comparison)
    benchmarks.push(await this.benchmarkLegacyExtraction(file));

    // Analyze results
    const analysis = this.analyzeResults(benchmarks);

    const result: ComparisonResult = {
      file: {
        name: file.name,
        size: file.size,
        type: file.type,
      },
      benchmarks,
      winner: analysis.winner,
      improvements: analysis.improvements,
      recommendations: analysis.recommendations,
      summary: analysis.summary,
    };

    console.log(`🏆 Benchmark completed. Winner: ${result.winner}`);
    console.log(`📊 Summary: ${result.summary}`);

    return result;
  }

  /**
   * ⚡ JSON Extraction Benchmark
   */
  private static async benchmarkJSONExtraction(
    file: File,
  ): Promise<ExtractionBenchmark> {
    const startTime = Date.now();
    const startMemory =
      (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
        ?.usedJSHeapSize || 0;

    try {
      console.log("🚀 Testing JSON extraction...");

      const extractionResult = await JSONPDFExtractor.extractCVFromJSON(file);

      const extractionTime = Date.now() - startTime;
      const endMemory =
        (performance as unknown as { memory?: { usedJSHeapSize: number } })
          .memory?.usedJSHeapSize || 0;
      const memoryUsed = endMemory - startMemory;

      if (extractionResult.success && extractionResult.cvData) {
        const cv = extractionResult.cvData;

        return {
          method: "JSON PDF Extraction",
          success: true,
          extractionTime,
          textLength:
            extractionResult.jsonResult?.metadata.cleanedCharacters || 0,
          confidence: extractionResult.jsonResult?.confidence || 0,
          candidateInfo: {
            name:
              cv.full_name !== "Unknown Candidate" ? cv.full_name : undefined,
            email: cv.email || undefined,
            phone: cv.phone || undefined,
            hasAddress: !!cv.address,
            hasSkills: !!cv.skills,
          },
          memoryUsage: memoryUsed,
          errors: [],
          details: {
            pages: extractionResult.jsonResult?.metadata.pageCount,
            textItems: extractionResult.jsonResult?.metadata.textItemsCount,
            fonts: extractionResult.jsonResult?.metadata.fonts.length,
            vietnameseChars:
              extractionResult.jsonResult?.metadata.hasVietnameseChars,
          },
        };
      } else {
        return {
          method: "JSON PDF Extraction",
          success: false,
          extractionTime,
          textLength: 0,
          confidence: 0,
          candidateInfo: {
            hasAddress: false,
            hasSkills: false,
          },
          memoryUsage: memoryUsed,
          errors: extractionResult.errors,
          details: null,
        };
      }
    } catch (error) {
      return {
        method: "JSON PDF Extraction",
        success: false,
        extractionTime: Date.now() - startTime,
        textLength: 0,
        confidence: 0,
        candidateInfo: {
          hasAddress: false,
          hasSkills: false,
        },
        memoryUsage: 0,
        errors: [error.message],
        details: null,
      };
    }
  }

  /**
   * 🔧 Binary Extraction Benchmark
   */
  private static async benchmarkBinaryExtraction(
    file: File,
  ): Promise<ExtractionBenchmark> {
    const startTime = Date.now();
    const startMemory = performance.memory?.usedJSHeapSize || 0;

    try {
      console.log("🔧 Testing binary extraction...");

      const extractionResult =
        await EnhancedPDFTextExtractor.extractCleanText(file);

      const extractionTime = Date.now() - startTime;
      const endMemory = performance.memory?.usedJSHeapSize || 0;
      const memoryUsed = endMemory - startMemory;

      if (extractionResult && extractionResult.text.length > 50) {
        // Apply Vietnamese CV extraction
        const cvData = VietnameseCVExtractor.extractCandidateInfo(
          extractionResult.text,
          file.name,
        );

        if (cvData) {
          return {
            method: "Binary Enhanced Extraction",
            success: true,
            extractionTime,
            textLength: extractionResult.text.length,
            confidence: extractionResult.confidence,
            candidateInfo: {
              name:
                cvData.full_name !== "Unknown Candidate"
                  ? cvData.full_name
                  : undefined,
              email: cvData.email || undefined,
              phone: cvData.phone || undefined,
              hasAddress: !!cvData.address,
              hasSkills: !!cvData.skills,
            },
            memoryUsage: memoryUsed,
            errors: [],
            details: {
              method: extractionResult.method,
              totalChars: extractionResult.metadata.totalCharacters,
              vietnameseChars: extractionResult.metadata.vietnameseCharacters,
              extractionMethods: extractionResult.metadata.extractionMethods,
            },
          };
        }
      }

      return {
        method: "Binary Enhanced Extraction",
        success: false,
        extractionTime,
        textLength: extractionResult?.text.length || 0,
        confidence: extractionResult?.confidence || 0,
        candidateInfo: {
          hasAddress: false,
          hasSkills: false,
        },
        memoryUsage: memoryUsed,
        errors: ["Could not extract candidate information"],
        details: extractionResult
          ? {
              method: extractionResult.method,
              textLength: extractionResult.text.length,
            }
          : null,
      };
    } catch (error) {
      return {
        method: "Binary Enhanced Extraction",
        success: false,
        extractionTime: Date.now() - startTime,
        textLength: 0,
        confidence: 0,
        candidateInfo: {
          hasAddress: false,
          hasSkills: false,
        },
        memoryUsage: 0,
        errors: [error.message],
        details: null,
      };
    }
  }

  /**
   * 🔄 Legacy Extraction Benchmark
   */
  private static async benchmarkLegacyExtraction(
    file: File,
  ): Promise<ExtractionBenchmark> {
    const startTime = Date.now();
    const startMemory = performance.memory?.usedJSHeapSize || 0;

    try {
      console.log("🔄 Testing legacy extraction...");

      // Simple filename-based extraction for comparison
      const cvData = VietnameseCVExtractor.extractFromFilenameFallback(
        file.name,
      );

      const extractionTime = Date.now() - startTime;
      const endMemory = performance.memory?.usedJSHeapSize || 0;
      const memoryUsed = endMemory - startMemory;

      if (cvData) {
        return {
          method: "Legacy Filename Extraction",
          success: true,
          extractionTime,
          textLength: cvData.extractedText.length,
          confidence: 0.3, // Low confidence for filename-only
          candidateInfo: {
            name: cvData.full_name,
            email: cvData.email || undefined,
            phone: cvData.phone || undefined,
            hasAddress: !!cvData.address,
            hasSkills: !!cvData.skills,
          },
          memoryUsage: memoryUsed,
          errors: [],
          details: {
            method: "filename-only",
            source: file.name,
          },
        };
      } else {
        return {
          method: "Legacy Filename Extraction",
          success: false,
          extractionTime,
          textLength: 0,
          confidence: 0,
          candidateInfo: {
            hasAddress: false,
            hasSkills: false,
          },
          memoryUsage: memoryUsed,
          errors: ["Could not extract name from filename"],
          details: { filename: file.name },
        };
      }
    } catch (error) {
      return {
        method: "Legacy Filename Extraction",
        success: false,
        extractionTime: Date.now() - startTime,
        textLength: 0,
        confidence: 0,
        candidateInfo: {
          hasAddress: false,
          hasSkills: false,
        },
        memoryUsage: 0,
        errors: [error.message],
        details: null,
      };
    }
  }

  /**
   * 📊 ANALYZE RESULTS
   */
  private static analyzeResults(benchmarks: ExtractionBenchmark[]): {
    winner: string;
    improvements: {
      speedup: string;
      accuracyGain: string;
      memoryEfficiency: string;
    };
    recommendations: string[];
    summary: string;
  } {
    // Find successful methods
    const successfulMethods = benchmarks.filter((b) => b.success);

    if (successfulMethods.length === 0) {
      return {
        winner: "None",
        improvements: {
          speedup: "N/A",
          accuracyGain: "N/A",
          memoryEfficiency: "N/A",
        },
        recommendations: [
          "All extraction methods failed",
          "Consider manual data entry",
          "Check PDF quality and format",
        ],
        summary:
          "Không có phương pháp nào thành công. PDF có thể bị corrupt hoặc định dạng không hỗ trợ.",
      };
    }

    // Rank by overall score (weighted combination)
    const scoredMethods = successfulMethods.map((method) => {
      const speedScore =
        method.extractionTime < 1000
          ? 100
          : Math.max(0, 100 - method.extractionTime / 100);
      const confidenceScore = method.confidence * 100;
      const completenessScore = this.calculateCompletenessScore(
        method.candidateInfo,
      );
      const memoryScore = method.memoryUsage
        ? Math.max(0, 100 - method.memoryUsage / 1000000)
        : 50;

      const totalScore =
        speedScore * 0.25 +
        confidenceScore * 0.35 +
        completenessScore * 0.3 +
        memoryScore * 0.1;

      return { ...method, score: totalScore };
    });

    scoredMethods.sort((a, b) => b.score - a.score);
    const winner = scoredMethods[0];

    // Calculate improvements
    const jsonMethod = benchmarks.find((b) => b.method.includes("JSON"));
    const binaryMethod = benchmarks.find((b) => b.method.includes("Binary"));

    let speedup = "N/A";
    let accuracyGain = "N/A";
    let memoryEfficiency = "N/A";

    if (
      jsonMethod &&
      binaryMethod &&
      jsonMethod.success &&
      binaryMethod.success
    ) {
      const speedImprovement =
        ((binaryMethod.extractionTime - jsonMethod.extractionTime) /
          binaryMethod.extractionTime) *
        100;
      speedup =
        speedImprovement > 0
          ? `${speedImprovement.toFixed(1)}% faster`
          : `${Math.abs(speedImprovement).toFixed(1)}% slower`;

      const accuracyImprovement =
        ((jsonMethod.confidence - binaryMethod.confidence) /
          binaryMethod.confidence) *
        100;
      accuracyGain =
        accuracyImprovement > 0
          ? `${accuracyImprovement.toFixed(1)}% more accurate`
          : `${Math.abs(accuracyImprovement).toFixed(1)}% less accurate`;

      if (jsonMethod.memoryUsage && binaryMethod.memoryUsage) {
        const memoryImprovement =
          ((binaryMethod.memoryUsage - jsonMethod.memoryUsage) /
            binaryMethod.memoryUsage) *
          100;
        memoryEfficiency =
          memoryImprovement > 0
            ? `${memoryImprovement.toFixed(1)}% less memory`
            : `${Math.abs(memoryImprovement).toFixed(1)}% more memory`;
      }
    }

    // Generate recommendations
    const recommendations = this.generateRecommendations(benchmarks, winner);

    // Create summary
    const summary = this.generateSummary(winner, benchmarks.length);

    return {
      winner: winner.method,
      improvements: {
        speedup,
        accuracyGain,
        memoryEfficiency,
      },
      recommendations,
      summary,
    };
  }

  private static calculateCompletenessScore(candidateInfo: {
    name?: string;
    email?: string;
    phone?: string;
    hasAddress: boolean;
    hasSkills: boolean;
  }): number {
    let score = 0;
    if (candidateInfo.name) score += 40;
    if (candidateInfo.email) score += 30;
    if (candidateInfo.phone) score += 20;
    if (candidateInfo.hasAddress) score += 5;
    if (candidateInfo.hasSkills) score += 5;
    return score;
  }

  private static generateRecommendations(
    benchmarks: ExtractionBenchmark[],
    winner: ExtractionBenchmark & { score: number },
  ): string[] {
    const recommendations: string[] = [];

    if (winner.method.includes("JSON")) {
      recommendations.push("✅ Sử dụng JSON extraction làm phương pháp chính");
      recommendations.push("⚡ JSON extraction có hiệu suất tốt nhất");
    }

    if (benchmarks.some((b) => !b.success)) {
      recommendations.push("🔄 Cần có fallback method cho PDF chất lượng kém");
    }

    const avgTime =
      benchmarks.reduce((sum, b) => sum + b.extractionTime, 0) /
      benchmarks.length;
    if (avgTime > 5000) {
      recommendations.push("⏰ Cân nhắc optimization cho file lớn");
    }

    recommendations.push("📊 Monitor extraction performance thường xuyên");

    return recommendations;
  }

  private static generateSummary(
    winner: ExtractionBenchmark & { score: number },
    totalMethods: number,
  ): string {
    return `${winner.method} là phương pháp tốt nhất với confidence ${(winner.confidence * 100).toFixed(1)}% và thời gian xử lý ${winner.extractionTime}ms. Đã test ${totalMethods} phương pháp.`;
  }

  /**
   * 📈 GET SIMPLE PERFORMANCE STATS
   */
  static async getQuickComparison(file: File): Promise<{
    jsonExtraction: { time: number; success: boolean; confidence: number };
    binaryExtraction: { time: number; success: boolean; confidence: number };
    recommendation: string;
  }> {
    console.log(`⚡ Quick comparison for: ${file.name}`);

    // Quick JSON test
    const jsonStart = Date.now();
    const jsonResult = { success: false, confidence: 0 };
    try {
      const result = await JSONPDFExtractor.extractCVFromJSON(file);
      jsonResult.success = result.success;
      jsonResult.confidence = result.jsonResult?.confidence || 0;
    } catch (error) {
      // Silent fail for comparison
    }
    const jsonTime = Date.now() - jsonStart;

    // Quick binary test
    const binaryStart = Date.now();
    const binaryResult = { success: false, confidence: 0 };
    try {
      const result = await EnhancedPDFTextExtractor.extractCleanText(file);
      if (result && result.text.length > 50) {
        binaryResult.success = true;
        binaryResult.confidence = result.confidence;
      }
    } catch (error) {
      // Silent fail for comparison
    }
    const binaryTime = Date.now() - binaryStart;

    // Make recommendation
    let recommendation = "Use JSON extraction";
    if (!jsonResult.success && binaryResult.success) {
      recommendation = "Use binary extraction";
    } else if (!jsonResult.success && !binaryResult.success) {
      recommendation = "Use OCR or manual entry";
    }

    return {
      jsonExtraction: { time: jsonTime, ...jsonResult },
      binaryExtraction: { time: binaryTime, ...binaryResult },
      recommendation,
    };
  }
}

export default PDFExtractionComparison;

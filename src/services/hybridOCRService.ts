/**
 * Hybrid OCR Service
 *
 * Multi-tier OCR system with intelligent fallback:
 * Tier 1: Tesseract.js (client-side, FREE, unlimited)
 * Tier 2: OCR.space API (FREE 25k/month, better quality)
 */

import { OCRService } from "./ocrService";
import { OCRSpaceService } from "./ocrSpaceService";
import * as pdfjsLib from "pdfjs-dist";

export interface HybridOCRResult {
  text: string;
  confidence: number;
  method: string;
  tier: 1 | 2;
  processingTime: number;
  fallbackUsed: boolean;
}

export class HybridOCRService {
  /**
   * Perform OCR with automatic fallback
   */
  static async performOCR(file: File): Promise<HybridOCRResult> {
    const startTime = Date.now();
    let fallbackUsed = false;

    console.log("🔄 Starting Hybrid OCR processing...");

    // ===============================
    // TIER 1: Tesseract.js (Client-side)
    // ===============================
    console.log("🔍 Tier 1: Attempting Tesseract.js OCR (client-side)...");

    try {
      const tesseractResult = await OCRService.performOCR(file);

      console.log("✅ Tesseract.js result:", {
        confidence: Math.round(tesseractResult.confidence * 100) + "%",
        textLength: tesseractResult.text.length,
        textPreview: tesseractResult.text.substring(0, 100),
      });

      // Check if Tesseract result is good enough
      if (
        this.isResultAcceptable(
          tesseractResult.text,
          tesseractResult.confidence,
        )
      ) {
        console.log("✅ Tesseract.js result acceptable - using Tier 1");
        return {
          text: tesseractResult.text,
          confidence: tesseractResult.confidence,
          method: "Tesseract.js (Client-side)",
          tier: 1,
          processingTime: Date.now() - startTime,
          fallbackUsed: false,
        };
      }

      console.warn(
        `⚠️ Tesseract.js low quality (confidence: ${Math.round(tesseractResult.confidence * 100)}%) - trying fallback...`,
      );
      fallbackUsed = true;
    } catch (error) {
      console.error("❌ Tesseract.js failed:", error);
      fallbackUsed = true;
    }

    // ===============================
    // TIER 2: OCR.space API (FREE)
    // ===============================
    if (OCRSpaceService.isAvailable()) {
      console.log("🔍 Tier 2: Attempting OCR.space API (FREE tier)...");

      try {
        // Convert first page to base64
        console.log("📄 Converting PDF page to image...");
        const base64Image = await this.convertPDFPageToBase64(file, 1, 2.5);

        const ocrSpaceResult = await OCRSpaceService.performOCR(base64Image);

        console.log("✅ OCR.space result:", {
          confidence: Math.round(ocrSpaceResult.confidence * 100) + "%",
          textLength: ocrSpaceResult.text.length,
          usage: OCRSpaceService.getUsageStats().count + "/25000",
          textPreview: ocrSpaceResult.text.substring(0, 100),
        });

        // OCR.space result is usually good
        if (
          this.isResultAcceptable(
            ocrSpaceResult.text,
            ocrSpaceResult.confidence,
          )
        ) {
          console.log("✅ OCR.space result acceptable - using Tier 2");
          return {
            text: ocrSpaceResult.text,
            confidence: ocrSpaceResult.confidence,
            method: "OCR.space API (Tier 2)",
            tier: 2,
            processingTime: Date.now() - startTime,
            fallbackUsed: true,
          };
        }

        console.warn(
          `⚠️ OCR.space result not acceptable - no more tiers available`,
        );
      } catch (error) {
        console.error("❌ OCR.space failed:", error);
      }
    } else {
      console.warn(
        "⚠️ OCR.space not available (no API key or rate limit reached)",
      );
    }

    // ===============================
    // FALLBACK: Return best result we have
    // ===============================
    console.warn(
      "⚠️ All OCR tiers completed, returning Tesseract result as fallback",
    );

    // Try Tesseract again as last resort
    try {
      const finalResult = await OCRService.performOCR(file);
      return {
        text: finalResult.text,
        confidence: finalResult.confidence,
        method: "Tesseract.js (Fallback)",
        tier: 1,
        processingTime: Date.now() - startTime,
        fallbackUsed: true,
      };
    } catch (error) {
      // Absolute fallback - return empty result
      console.error("❌ Even fallback Tesseract failed:", error);
      return {
        text: "",
        confidence: 0,
        method: "Failed (No OCR available)",
        tier: 1,
        processingTime: Date.now() - startTime,
        fallbackUsed: true,
      };
    }
  }

  /**
   * Check if OCR result is acceptable
   */
  private static isResultAcceptable(text: string, confidence: number): boolean {
    // Minimum text length
    if (text.length < 20) {
      console.log(
        `❌ Result not acceptable: text too short (${text.length} chars)`,
      );
      return false;
    }

    // Minimum confidence for Tier 1 (Tesseract)
    const minConfidence = 0.7; // 70%

    if (confidence < minConfidence) {
      console.log(
        `❌ Result not acceptable: low confidence (${Math.round(confidence * 100)}%)`,
      );
      return false;
    }

    // Check text quality (not just random characters)
    const wordCount = text.trim().split(/\s+/).length;
    if (wordCount < 5) {
      console.log(`❌ Result not acceptable: too few words (${wordCount})`);
      return false;
    }

    // Check for Vietnamese or English characters
    const hasValidChars =
      /[a-zA-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮÝỲỴỶỸĐ]/.test(
        text,
      );
    if (!hasValidChars) {
      console.log(
        `❌ Result not acceptable: no valid Vietnamese/English chars`,
      );
      return false;
    }

    console.log(
      `✅ Result acceptable: ${text.length} chars, ${Math.round(confidence * 100)}% confidence, ${wordCount} words`,
    );
    return true;
  }

  /**
   * Convert PDF page to base64 image for API
   */
  private static async convertPDFPageToBase64(
    pdfFile: File,
    pageNumber: number = 1,
    scale: number = 2.5,
  ): Promise<string> {
    try {
      // Load PDF
      const arrayBuffer = await pdfFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      console.log(`📄 PDF loaded: ${pdf.numPages} pages`);

      // Get page
      const page = await pdf.getPage(pageNumber);

      // Create canvas with high DPI
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true })!;

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      console.log(
        `🖼️ Canvas size: ${canvas.width}x${canvas.height}px (${Math.round(scale * 72)} DPI)`,
      );

      // Render page to canvas
      await page.render({
        canvasContext: context,
        viewport: viewport,
      }).promise;

      // Convert to base64 (remove data:image/png;base64, prefix)
      const base64 = canvas.toDataURL("image/png").split(",")[1];

      console.log(
        `✅ PDF page converted to base64 (${Math.round(base64.length / 1024)}KB)`,
      );

      return base64;
    } catch (error) {
      console.error("❌ Failed to convert PDF to image:", error);
      throw new Error(`PDF conversion failed: ${error.message}`);
    }
  }

  /**
   * Get OCR usage statistics (all tiers)
   */
  static getUsageStatistics(): {
    tier1: string;
    tier2: ReturnType<typeof OCRSpaceService.getUsageStats>;
  } {
    return {
      tier1: "Unlimited (client-side)",
      tier2: OCRSpaceService.getUsageStats(),
    };
  }
}

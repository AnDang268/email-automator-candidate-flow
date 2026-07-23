/**
 * 🚀 Dynamic OCR Service
 *
 * Uses OCR providers configured in NEW database tables:
 * - ocr_instance_configs: User's configured OCR instances with API keys
 * - ocr_provider_configs: Available OCR provider definitions
 *
 * Supports multiple providers with automatic fallback:
 * - Tesseract.js (free, client-side) with PDF-to-Image conversion
 * - CompDF API (paid, high quality)
 * - OCR.space API (freemium, good Vietnamese support)
 * - Google Cloud Vision (paid, highest quality)
 *
 * ⚠️ NO LONGER uses app_config table - fully migrated to dedicated OCR tables
 */

import { OCRProvider } from "./ocrAppConfigService"; // Type only
import {
  newOCRConfigService,
  type OCRInstanceConfig,
} from "./newOCRConfigService";
import { VietnameseTextNormalizer } from "@/utils/vietnameseTextNormalizer";
import { PDFToImageService } from "./pdfToImageService";
import { createWorker } from "tesseract.js";
import { OCRHandlerRegistry } from "./core/OCRHandlerRegistry";
// Import handlers to auto-register them
import "./ocr/handlers/OCRProviderHandlers";

export interface DynamicOCRResult {
  text: string;
  confidence: number;
  method: string;
  providerId: string;
  providerName: string;
  processingTime: number;
  fallbackUsed: boolean;
}

export class DynamicOCRService {
  /**
   * Perform OCR using enabled providers from database
   * Automatically tries providers in order until success
   */
  static async performOCR(file: File): Promise<DynamicOCRResult> {
    const startTime = Date.now();

    console.log("🔄 Starting Dynamic OCR processing (database-driven)...");

    // Step 0: Check file size to prevent memory issues
    const maxSizeMB = 10; // 10MB limit
    const fileSizeMB = file.size / (1024 * 1024);

    if (fileSizeMB > maxSizeMB) {
      console.warn(
        `⚠️ File size ${fileSizeMB.toFixed(1)}MB exceeds ${maxSizeMB}MB limit. This may cause memory issues.`,
      );
      // Don't throw error, just warn - let it try with limited providers
    }

    console.log(
      `📄 Processing file: ${file.name} (${fileSizeMB.toFixed(1)}MB)`,
    );

    // Step 1: Get enabled providers from database
    const providers = await this.getEnabledProviders();

    if (providers.length === 0) {
      console.warn(
        "⚠️ No OCR providers enabled in database! Using Tesseract.js as fallback.",
      );
      return await this.useTesseractFallback(file, startTime);
    }

    console.log(
      `✅ Found ${providers.length} enabled OCR provider(s):`,
      providers.map((p) => p.display_name).join(", "),
    );

    // Step 2: Try each provider in order
    let fallbackUsed = false; // Track if we fell back to secondary providers
    void fallbackUsed; // Prevent unused warning (will be used in future logging)

    for (let i = 0; i < providers.length; i++) {
      const provider = providers[i];
      const isFirstProvider = i === 0;

      console.log(
        `🔍 Trying provider ${i + 1}/${providers.length}: ${provider.display_name}...`,
      );

      try {
        const result = await this.processWithProvider(provider, file);

        // Normalize Vietnamese text (NFD → NFC) to fix Microsoft Word encoding
        const normalizedText = this.normalizeVietnameseText(result.text);

        if (this.isResultAcceptable(normalizedText, result.confidence)) {
          console.log(
            `✅ ${provider.display_name} succeeded! Using this result.`,
          );

          return {
            text: normalizedText, // Use normalized text
            confidence: result.confidence,
            method: result.method,
            providerId: provider.id,
            providerName: provider.display_name,
            processingTime: Date.now() - startTime,
            fallbackUsed: !isFirstProvider,
          };
        }

        console.warn(
          `⚠️ ${provider.display_name} result not acceptable, trying next provider...`,
        );
        fallbackUsed = true;
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        console.error(`❌ ${provider.display_name} failed: ${errorMsg}`);
        fallbackUsed = true;
        // Continue to next provider
      }
    }

    // Step 3: All providers failed - use Tesseract as absolute fallback
    console.warn(
      "⚠️ All configured providers failed, using Tesseract.js fallback...",
    );
    return await this.useTesseractFallback(file, startTime, true);
  }

  /**
   * Normalize Vietnamese text from NFD (decomposed) to NFC (composed)
   * Delegates to utility class for consistent normalization
   */
  private static normalizeVietnameseText(text: string): string {
    return VietnameseTextNormalizer.normalizeForCVExtraction(text);
  }

  /**
   * Get enabled OCR providers from NEW database tables ONLY
   * Returns instances sorted by priority (default first, then others)
   *
   * ⚠️ NO FALLBACK to app_config - only uses ocr_instance_configs + ocr_provider_configs tables
   */
  private static async getEnabledProviders(): Promise<OCRProvider[]> {
    try {
      console.log(
        "🔍 Loading OCR providers from database tables (ocr_instance_configs + ocr_provider_configs)...",
      );

      // Load from NEW tables ONLY
      const instancesResult = await newOCRConfigService.getEnabledInstances();

      if (!instancesResult.success || !instancesResult.data) {
        console.error(
          "❌ Failed to load OCR instances:",
          instancesResult.error,
        );
        console.warn(
          "⚠️ No enabled OCR providers found - OCR will use Tesseract fallback",
        );
        return [];
      }

      if (instancesResult.data.length === 0) {
        console.warn("⚠️ No enabled OCR instances in database");
        console.warn("💡 Go to System Admin → OCR Config to enable providers");
        return [];
      }

      console.log(
        `✅ Found ${instancesResult.data.length} enabled instance(s):`,
        instancesResult.data
          .map((i: OCRInstanceConfig) => i.instance_name)
          .join(", "),
      );

      // Convert new format to OCRProvider format for compatibility
      const providers: OCRProvider[] = instancesResult.data.map(
        (instance: OCRInstanceConfig) => ({
          id: instance.id,
          provider_name:
            (instance.provider_config?.provider_id as any) || "tesseract",
          display_name:
            instance.provider_config?.display_name || instance.instance_name,
          enabled: instance.enabled,
          is_default: instance.is_default,
          priority: instance.priority,
          config: {
            ...instance.config_data,
            ...instance.credentials,
          },
        }),
      );

      // Sort by priority (default first, then lower number = higher priority)
      return providers.sort((a, b) => {
        if (a.is_default && !b.is_default) return -1;
        if (!a.is_default && b.is_default) return 1;
        return a.priority - b.priority;
      });
    } catch (error) {
      console.error("❌ Failed to load OCR providers from database:", error);
      console.warn("⚠️ OCR will fall back to Tesseract.js");
      return [];
    }
  }

  /**
   * Process file with specific provider with timeout - DYNAMIC EXECUTION (NO HARDCODE!)
   */
  private static async processWithProvider(
    provider: OCRProvider,
    file: File,
  ): Promise<{ text: string; confidence: number; method: string }> {
    // Add timeout wrapper to prevent hanging
    const timeoutMs = 180000; // 180 seconds timeout (increased for large files)

    const processPromise = async () => {
      // ✅ DYNAMIC EXECUTION - NO MORE SWITCH CASE!
      console.log(
        `🔄 Dynamic execution for provider: ${provider.provider_name} (instance: ${provider.id})`,
      );

      // Check if provider is registered
      if (!OCRHandlerRegistry.isRegistered(provider.provider_name)) {
        throw new Error(
          `Provider ${provider.provider_name} is not registered. Available: ${OCRHandlerRegistry.getRegisteredProviders().join(", ")}`,
        );
      }

      // Execute provider dynamically from registry using provider_name (handler key), not instance ID
      return await OCRHandlerRegistry.execute(
        provider.provider_name,
        file,
        provider.config || {},
      );
    };

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(
          new Error(
            `OCR timeout after ${timeoutMs / 1000}s for provider ${provider.display_name}`,
          ),
        );
      }, timeoutMs);
    });

    return Promise.race([processPromise(), timeoutPromise]);
  }

  /**
   * Use Tesseract.js (client-side, free) - ENHANCED with PDF-to-Image conversion
   */
  private static async useTesseract(
    file: File,
  ): Promise<{ text: string; confidence: number; method: string }> {
    console.log("🔍 Using Enhanced Tesseract.js (PDF-to-Image)...");

    try {
      const textResults: string[] = [];
      let avgConfidence = 0;

      // Check if file is PDF
      if (
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf")
      ) {
        console.log("📄 PDF detected - converting to images for OCR...");

        // Step 1: Convert PDF to images
        const pageImages = await PDFToImageService.convertPDFToImages(file, {
          scale: 2.0, // Good balance of quality vs speed
          maxPages: 3, // Limit to first 3 pages for performance
          format: "imagedata",
        });

        if (pageImages.length === 0) {
          throw new Error("No pages could be converted to images");
        }

        console.log(
          `🖼️ Successfully converted ${pageImages.length} pages to images`,
        );

        // Step 2: OCR each page image
        for (const pageImage of pageImages) {
          console.log(`🔄 OCR processing page ${pageImage.pageNumber}...`);

          try {
            // Create worker for this page
            const worker = await createWorker("vie", 1, {
              logger: (m) => {
                if (m.status === "recognizing text") {
                  console.log(
                    `📝 Page ${pageImage.pageNumber}: ${Math.round(m.progress * 100)}%`,
                  );
                }
              },
            });

            // Perform OCR
            const result = await worker.recognize(pageImage.canvas);

            // Terminate worker to free memory
            await worker.terminate();

            if (result.data.text.trim()) {
              textResults.push(
                `--- Page ${pageImage.pageNumber} ---\n${result.data.text.trim()}`,
              );
              avgConfidence += result.data.confidence;
              console.log(
                `✅ Page ${pageImage.pageNumber}: ${result.data.text.length} chars, ${result.data.confidence}% confidence`,
              );
            } else {
              console.warn(`⚠️ Page ${pageImage.pageNumber}: No text found`);
            }
          } catch (pageError) {
            console.error(
              `❌ OCR failed for page ${pageImage.pageNumber}:`,
              pageError,
            );
            // Continue with other pages
          }
        }

        // Calculate average confidence
        avgConfidence =
          pageImages.length > 0 ? avgConfidence / pageImages.length : 0;
      } else {
        // Direct image file - use worker method
        console.log("🖼️ Image file detected - direct OCR processing...");

        const worker = await createWorker("vie", 1, {
          logger: (m) => {
            if (m.status === "recognizing text") {
              console.log(`📝 OCR Progress: ${Math.round(m.progress * 100)}%`);
            }
          },
        });

        const result = await worker.recognize(file);
        await worker.terminate();

        textResults.push(result.data.text);
        avgConfidence = result.data.confidence;
      }

      // Combine all text results
      const finalText = textResults.join("\n\n");

      if (!finalText.trim()) {
        throw new Error("No text extracted from any pages");
      }

      console.log(
        `🎯 Tesseract.js completed: ${finalText.length} chars, avg confidence: ${avgConfidence.toFixed(1)}%`,
      );

      return {
        text: finalText,
        confidence: avgConfidence / 100, // Convert to 0-1 scale
        method: "Enhanced Tesseract.js (PDF-to-Image)",
      };
    } catch (error) {
      console.error("Enhanced Tesseract.js error:", error);
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      throw new Error(`Enhanced Tesseract.js failed: ${errorMsg}`);
    }
  }

  /**
   * Extract text using CompDF API
   * @param file File to extract text from
   * @param publicKey Public key for CompDF API
   * @param secretKey Secret key for CompDF API
   */
  private static async useCompDF(
    file: File,
    publicKey?: string,
    secretKey?: string,
  ): Promise<{ text: string; confidence: number; method: string }> {
    console.log("🔍 Using CompDF API...");

    if (!publicKey || !secretKey) {
      throw new Error("CompDF API keys are required");
    }

    try {
      // Convert file to base64 for CompDF API
      const base64 = await this.convertPDFToBase64(file);

      // CompDF API endpoint for text extraction (updated)
      const endpoint = "https://api.compdf.com/v1/pdf/ocr";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${publicKey}:${secretKey}`,
        },
        body: JSON.stringify({
          file: base64,
          output_format: "text",
          project_name: "HR",
        }),
      });

      if (!response.ok) {
        throw new Error(`CompDF API failed: ${response.statusText}`);
      }

      const data = await response.json();
      const text = data.text || data.content || "";

      return {
        text,
        confidence: 0.9, // CompDF is high quality AI-powered OCR
        method: "CompDF API",
      };
    } catch (error) {
      console.error("CompDF OCR error:", error);
      throw new Error(
        `CompDF processing failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Use OCR.space API
   */
  private static async useOCRSpace(
    file: File,
    apiKey?: string,
  ): Promise<{ text: string; confidence: number; method: string }> {
    console.log("🔍 Using OCR.space API...");

    if (!apiKey || apiKey.trim() === "") {
      console.warn(
        "⚠️ OCR.space API key not configured - skipping this provider",
      );
      throw new Error("OCR.space API key not configured");
    }

    // Convert PDF to base64 for OCR.space API
    const base64Data = await this.convertPDFToBase64(file);

    // Check file size and compress if needed (OCR.space limit: 1024 KB)
    let pdfBlob = new Blob(
      [
        new Uint8Array(
          atob(base64Data)
            .split("")
            .map((c) => c.charCodeAt(0)),
        ),
      ],
      {
        type: "application/pdf",
      },
    );

    const fileSizeKB = pdfBlob.size / 1024;
    console.log(`📁 PDF file size: ${fileSizeKB.toFixed(2)} KB`);

    if (fileSizeKB > 1024) {
      console.log(
        `⚠️ File too large for OCR.space (${fileSizeKB.toFixed(2)} KB > 1024 KB), attempting compression...`,
      );

      // Try to compress by converting to lower quality image first
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        // Create image from PDF blob URL
        const url = URL.createObjectURL(pdfBlob);
        const img = new Image();

        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = url;
        });

        // Resize to reduce file size
        const scale = Math.sqrt(1024 / fileSizeKB); // Scale to target ~1024KB
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Convert to compressed JPEG
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.7);
        const compressedBlob = await fetch(compressedDataUrl).then((r) =>
          r.blob(),
        );

        URL.revokeObjectURL(url);

        console.log(
          `✅ Compressed file from ${fileSizeKB.toFixed(2)} KB to ${(compressedBlob.size / 1024).toFixed(2)} KB`,
        );
        pdfBlob = compressedBlob;
      } catch (compressionError) {
        console.warn(
          "⚠️ PDF compression failed, proceeding with original file:",
          compressionError,
        );
        // Continue with original file - OCR.space will reject it but that's better than crashing
      }
    }

    // Call OCR.space API with proper PDF content type and timeout
    const formData = new FormData();
    formData.append("apikey", apiKey);
    formData.append("language", "eng"); // English (vie not supported)
    formData.append("isOverlayRequired", "false");
    formData.append("detectOrientation", "true");
    formData.append("scale", "true");
    formData.append("filetype", pdfBlob.type.includes("pdf") ? "PDF" : "JPG"); // Auto-detect type

    formData.append("file", pdfBlob, file.name);

    // Add timeout controller for fetch
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000); // 120 second timeout (increased from 45s for large PDFs)

    try {
      const response = await fetch("https://api.ocr.space/parse/image", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(
          `OCR.space API failed: ${response.status} ${response.statusText}`,
        );
      }

      const data = await response.json();

      if (data.IsErroredOnProcessing) {
        throw new Error(data.ErrorMessage || "OCR.space processing error");
      }

      const text = data.ParsedResults?.[0]?.ParsedText || "";

      if (!text.trim()) {
        throw new Error("OCR.space returned empty text");
      }

      return {
        text,
        confidence: 0.85, // OCR.space doesn't provide confidence, use reasonable default
        method: "OCR.space API",
      };
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error("OCR.space request timed out after 120 seconds");
      }

      throw error;
    }
  }

  /**
   * Use Google Cloud Vision API
   */
  private static async useGoogleVision(
    file: File,
    apiKey?: string,
  ): Promise<{ text: string; confidence: number; method: string }> {
    console.log("🔍 Using Google Cloud Vision API...");

    if (!apiKey || apiKey.trim() === "") {
      console.warn(
        "⚠️ Google Cloud Vision API key not configured - skipping this provider",
      );
      throw new Error("Google Cloud Vision API key not configured");
    }

    // Convert PDF to base64
    const base64Image = await this.convertPDFToBase64(file);

    // Call Google Vision API
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requests: [
            {
              image: { content: base64Image },
              features: [{ type: "TEXT_DETECTION", maxResults: 1 }],
            },
          ],
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Google Vision API failed: ${response.statusText}`);
    }

    const data = await response.json();
    const text = data.responses[0]?.fullTextAnnotation?.text || "";

    return {
      text,
      confidence: 0.95, // Google Vision is usually high quality
      method: "Google Cloud Vision API",
    };
  }

  /**
   * Convert PDF to base64 - FIXED: Direct approach for OCR.space compatibility
   */
  private static async convertPDFToBase64(file: File): Promise<string> {
    try {
      // OCR.space accepts PDF files directly as base64
      // No need for PDF.js conversion to image
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);

      // Convert to base64
      let binary = "";
      const len = uint8Array.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(uint8Array[i]);
      }

      return btoa(binary);
    } catch (error) {
      console.error("PDF to base64 conversion failed:", error);
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      throw new Error(`PDF conversion failed: ${errorMsg}`);
    }
  }

  /**
   * Tesseract fallback when no providers configured or all failed
   */
  private static async useTesseractFallback(
    file: File,
    startTime: number,
    allFailed: boolean = false,
  ): Promise<DynamicOCRResult> {
    try {
      const result = await this.useTesseract(file);

      // Normalize Vietnamese text before returning
      const normalizedText = this.normalizeVietnameseText(result.text);

      return {
        text: normalizedText, // Use normalized text
        confidence: result.confidence,
        method: "Tesseract.js (Fallback)",
        providerId: "tesseract",
        providerName: "Tesseract.js",
        processingTime: Date.now() - startTime,
        fallbackUsed: allFailed,
      };
    } catch (error) {
      console.error("❌ Even Tesseract fallback failed:", error);

      return {
        text: "",
        confidence: 0,
        method: "Failed (No OCR available)",
        providerId: "none",
        providerName: "None",
        processingTime: Date.now() - startTime,
        fallbackUsed: true,
      };
    }
  }

  /**
   * Check if OCR result is acceptable
   * ⭐ RELAXED VALIDATION: Accept lower quality results to avoid rejecting scanned PDFs
   */
  private static isResultAcceptable(text: string, confidence: number): boolean {
    // Minimum text length - RELAXED from 20 to 10 chars
    if (text.length < 10) {
      console.log(
        `❌ Result not acceptable: text too short (${text.length} chars)`,
      );
      return false;
    }

    // Minimum confidence - RELAXED from 65% to 50%
    const minConfidence = 0.5; // 50% (was 65%)
    if (confidence < minConfidence) {
      console.log(
        `❌ Result not acceptable: low confidence (${Math.round(confidence * 100)}%)`,
      );
      return false;
    }

    // Check text quality - RELAXED from 5 to 3 words
    const wordCount = text.trim().split(/\s+/).length;
    if (wordCount < 3) {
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
   * Get current OCR configuration summary from NEW database tables
   */
  static async getConfigSummary(): Promise<{
    totalProviders: number;
    enabledProviders: number;
    defaultProvider: string | null;
    availableProviders: string[];
  }> {
    try {
      // Get all providers with their instances from new tables
      const providersResult =
        await newOCRConfigService.getProvidersWithInstances();

      if (!providersResult.success || !providersResult.data) {
        console.warn("⚠️ Failed to load OCR config summary");
        return {
          totalProviders: 0,
          enabledProviders: 0,
          defaultProvider: null,
          availableProviders: [],
        };
      }

      // Flatten all instances from all providers
      const allInstances = providersResult.data.flatMap(
        (p: any) => p.instances || [],
      );
      const enabledInstances = allInstances.filter(
        (i: OCRInstanceConfig) => i.enabled,
      );
      const defaultInstance = enabledInstances.find(
        (i: OCRInstanceConfig) => i.is_default,
      );

      return {
        totalProviders: allInstances.length,
        enabledProviders: enabledInstances.length,
        defaultProvider:
          defaultInstance?.provider_config?.display_name ||
          defaultInstance?.instance_name ||
          null,
        availableProviders: Array.from(
          new Set(
            allInstances.map(
              (i: OCRInstanceConfig) =>
                i.provider_config?.display_name ||
                i.provider_config?.provider_id ||
                "Unknown",
            ),
          ),
        ),
      };
    } catch (error) {
      console.error("❌ Error getting OCR config summary:", error);
      return {
        totalProviders: 0,
        enabledProviders: 0,
        defaultProvider: null,
        availableProviders: [],
      };
    }
  }
}

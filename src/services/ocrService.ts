/**
 * OCR Service for handling image-based PDFs
 * Provides optical character recognition functionality for PDF files that contain images instead of text
 *
 * ⭐ NEW: Now supports dynamic OCR provider selection from database
 */

import { createWorker, PSM } from "tesseract.js";
import { DynamicOCRService } from "./dynamicOCRService";

export interface OCRResult {
  text: string;
  confidence: number;
  isImageBased: boolean;
  pages: Array<{
    pageNumber: number;
    text: string;
    confidence: number;
  }>;
}

export class OCRService {
  private static instance: OCRService;
  private worker: Tesseract.Worker | null = null;

  static getInstance(): OCRService {
    if (!OCRService.instance) {
      OCRService.instance = new OCRService();
    }
    return OCRService.instance;
  }

  private async initializeWorker(): Promise<void> {
    if (!this.worker) {
      console.log(
        "🔍 Initializing Tesseract OCR worker with Vietnamese language...",
      );

      // ⭐ IMPROVED: Use 'vie' for Vietnamese OCR with optimized settings
      this.worker = await createWorker("vie", 1, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
          }
        },
        // ⭐ NEW: Advanced Tesseract config for better accuracy
        // These settings optimize for Vietnamese scanned documents
        corePath: undefined, // Use default
        langPath: "https://tessdata.projectnaptha.com/4.0.0", // Tesseract training data
        cachePath: undefined,
        cacheMethod: "write",
      });

      // ⭐ NEW: Configure Tesseract parameters for optimal Vietnamese OCR
      await this.worker.setParameters({
        tessedit_pageseg_mode: PSM.AUTO_OSD, // PSM 1: Automatic page segmentation with OSD
        preserve_interword_spaces: "1", // Preserve spaces between words (important for Vietnamese)
        tessedit_char_whitelist: "", // Allow all characters (Vietnamese needs full Unicode)
      } as any); // Use 'as any' to bypass strict typing for Tesseract config

      console.log(
        "✅ OCR worker initialized with Vietnamese support + optimized settings",
      );
    }
  }

  async cleanup(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
    }
  }
  /**
   * Check if PDF is image-based by analyzing the extracted text
   * CONSERVATIVE APPROACH: Only identify as image-based if we're very confident
   */
  static isImageBasedPDF(extractedText: string): boolean {
    // If we have very little text or mostly non-readable characters, likely image-based
    const cleanText = extractedText.trim();

    // CONSERVATIVE: If we have any reasonable amount of text, consider it text-based
    if (cleanText.length > 200) {
      console.log(
        `📄 Sufficient text content (${cleanText.length} chars) - treating as text-based PDF`,
      );
      return false;
    }

    if (cleanText.length < 20) {
      console.log("🖼️ Very little text extracted - likely image-based PDF");
      return true;
    }

    // CONSERVATIVE: Much more lenient detection for image-based PDFs
    // Only flag as image-based if content is clearly garbled or non-text
    const readableChars =
      cleanText.match(
        /[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ0-9\s.,;:!?()[\]@_/\\=+"'`~#$%&*<>{}|\\-]/g,
      ) || [];
    const totalChars = cleanText.length;
    const readableRatio = readableChars.length / totalChars;

    // VERY conservative threshold - only flag as image if extremely low readability
    if (readableRatio < 0.2) {
      console.log(
        `🖼️ Very low readable character ratio (${Math.round(readableRatio * 100)}%) - likely image-based PDF`,
      );
      return true;
    }

    // Check for meaningful content - very lenient
    const words = cleanText.split(/\s+/).filter((word) => word.length > 1);
    const meaningfulWords = words.filter((word) => {
      // Accept almost any word-like content
      return (
        /[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
          word,
        ) ||
        /^\d+$/.test(word) ||
        /^[a-zA-Z0-9@._-]+$/.test(word) ||
        [
          "email",
          "gmail",
          "com",
          "org",
          "net",
          "edu",
          "linkedin",
          "github",
          "developer",
          "engineer",
        ].some((term) => word.toLowerCase().includes(term))
      );
    });

    // VERY lenient - only require 1 meaningful word out of 10
    if (words.length > 10 && meaningfulWords.length === 0) {
      console.log(
        `🖼️ No meaningful words found in ${words.length} words - likely image-based PDF`,
      );
      return true;
    }

    // Check for extreme garbling only
    const extremeGarblingPatterns = [
      /^[^a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ0-9\s]{20,}$/g, // Lines of only special chars
      /[^\w\s]{50,}/g, // Very long sequences of non-word characters
    ];

    let extremeGarblingCount = 0;
    extremeGarblingPatterns.forEach((pattern) => {
      const matches = cleanText.match(pattern) || [];
      extremeGarblingCount += matches.length;
    });

    // Only flag if we have extreme garbling
    if (extremeGarblingCount > 3) {
      console.log(
        `🖼️ Extreme garbling detected (${extremeGarblingCount} instances) - likely image-based PDF`,
      );
      return true;
    }

    console.log(
      `📄 Text-based PDF detected - readable ratio: ${Math.round(readableRatio * 100)}%, meaningful words: ${meaningfulWords.length}/${words.length}, total chars: ${cleanText.length}`,
    );
    return false;
  }
  /**
   * Extract text from image-based PDF using Tesseract.js OCR
   */
  async extractTextFromImagePDF(file: File): Promise<OCRResult> {
    try {
      console.log("🔍 Starting OCR processing for image-based PDF...");

      await this.initializeWorker();

      // Convert PDF to images
      const images = await this.convertPDFToImages(file);

      if (images.length === 0) {
        throw new Error("Could not convert PDF to images");
      }

      console.log(`📄 Converted PDF to ${images.length} images`);

      // Process each image with OCR
      const pages: Array<{
        pageNumber: number;
        text: string;
        confidence: number;
      }> = [];
      let totalText = "";
      let totalConfidence = 0;

      for (let i = 0; i < images.length; i++) {
        try {
          console.log(`🔍 Processing page ${i + 1}/${images.length}...`);

          const pageResult = await this.performOCROnImage(images[i], i + 1);
          pages.push(pageResult);

          totalText += pageResult.text + "\n\n";
          totalConfidence += pageResult.confidence;

          console.log(
            `✅ Page ${i + 1} processed: ${pageResult.text.length} chars, confidence: ${Math.round(pageResult.confidence * 100)}%`,
          );
        } catch (pageError) {
          console.warn(`⚠️ Failed to process page ${i + 1}:`, pageError);
          pages.push({
            pageNumber: i + 1,
            text: "",
            confidence: 0,
          });
        }
      }

      const averageConfidence =
        pages.length > 0 ? totalConfidence / pages.length : 0;

      // ✅ FIX: DO NOT use UnicodeSanitizer - it destroys OCR content
      // Only do minimal cleaning: trim whitespace and limit size
      const cleanedText = totalText
        .trim()
        .replace(/\n{3,}/g, "\n\n") // Collapse excessive newlines
        .substring(0, 50000); // Limit size

      console.log(
        `✅ OCR processing completed: ${cleanedText.length} characters extracted`,
      );
      console.log(`📝 OCR sample: "${cleanedText.substring(0, 300)}..."`);

      return {
        text: cleanedText,
        confidence: averageConfidence,
        isImageBased: true,
        pages,
      };
    } catch (error) {
      console.error("❌ OCR processing failed:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`OCR processing failed: ${errorMessage}`);
    }
  }
  /**
   * Convert PDF pages to images using PDF.js (browser-based approach)
   */
  private async convertPDFToImages(file: File): Promise<HTMLCanvasElement[]> {
    try {
      console.log("🖼️ Converting PDF to images...");

      // Import PDF.js dynamically
      const pdfjsLib = await import("pdfjs-dist");

      // Set up worker - Updated to version 5.4.296 to match package.json
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.4.296/build/pdf.worker.min.mjs?v=${Date.now()}`;

      // Read file as array buffer
      const arrayBuffer = await file.arrayBuffer();

      // Load PDF document
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;

      console.log(`📄 PDF loaded with ${pdf.numPages} pages`);

      const canvases: HTMLCanvasElement[] = [];

      // Convert each page to canvas
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        try {
          const page = await pdf.getPage(pageNum);

          // ⭐ IMPROVED: Much higher scale for scanned documents
          // Scale 4.0 = 288 DPI (optimal for OCR, was 144 DPI with scale 2.0)
          const scale = 4.0; // Increased from 2.0 - dramatically improves OCR accuracy
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d", {
            willReadFrequently: true, // Optimize for image processing
          });

          if (!context) {
            throw new Error(`Could not get canvas context for page ${pageNum}`);
          }

          canvas.height = viewport.height;
          canvas.width = viewport.width;

          // ⭐ IMPROVED: Better rendering quality settings
          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = "high";

          // Render page to canvas
          const renderContext = {
            canvasContext: context,
            viewport: viewport,
            canvas: canvas,
          };

          await page.render(renderContext).promise;

          // ⭐ NEW: Apply image preprocessing to improve OCR accuracy
          await this.preprocessCanvasForOCR(canvas, context);

          canvases.push(canvas);

          console.log(
            `✅ Page ${pageNum} converted to canvas (scale: ${scale}x, preprocessed)`,
          );
        } catch (pageError) {
          console.warn(`⚠️ Failed to convert page ${pageNum}:`, pageError);
        }
      }

      return canvases;
    } catch (error) {
      console.error("Failed to convert PDF to images:", error);

      // Check if this is a worker loading issue
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      if (errorMessage.includes("worker") || errorMessage.includes("Worker")) {
        console.warn("PDF.js worker issue detected, trying without worker...");

        try {
          // Import PDF.js again for retry
          const pdfjsLib = await import("pdfjs-dist");

          // Retry without worker
          pdfjsLib.GlobalWorkerOptions.workerSrc = "" as any; // Empty string to disable worker
          const arrayBuffer = await file.arrayBuffer();
          const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
          const pdf = await loadingTask.promise;

          const canvases: HTMLCanvasElement[] = [];

          // Convert each page to canvas without worker
          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            try {
              const page = await pdf.getPage(pageNum);
              const scale = 4.0; // Increased for better OCR
              const viewport = page.getViewport({ scale });

              const canvas = document.createElement("canvas");
              const context = canvas.getContext("2d", {
                willReadFrequently: true,
              });

              if (context) {
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                // Better rendering quality
                context.imageSmoothingEnabled = true;
                context.imageSmoothingQuality = "high";

                await page.render({
                  canvasContext: context,
                  viewport: viewport,
                  canvas: canvas,
                }).promise;

                // Apply preprocessing
                await this.preprocessCanvasForOCR(canvas, context);

                canvases.push(canvas);
                console.log(
                  `✅ Page ${pageNum} converted (no worker, preprocessed)`,
                );
              }
            } catch (pageError) {
              console.warn(`⚠️ Failed to convert page ${pageNum}:`, pageError);
            }
          }

          if (canvases.length > 0) {
            console.log(
              `✅ PDF converted without worker: ${canvases.length} pages`,
            );
            return canvases;
          }
        } catch (retryError) {
          console.error("Worker-less retry also failed:", retryError);
        }
      }

      // Fallback: create a placeholder canvas with error info
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (ctx) {
        canvas.width = 794;
        canvas.height = 1123;
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "black";
        ctx.font = "16px Arial";
        ctx.fillText("PDF conversion failed", 50, 50);
        ctx.fillText(`File: ${file.name}`, 50, 80);
        ctx.fillText(`Error: ${errorMessage.substring(0, 50)}...`, 50, 110);

        return [canvas];
      }

      throw new Error(`Could not convert PDF to images: ${errorMessage}`);
    }
  }

  /**
   * ⭐ NEW: Preprocess canvas image to improve OCR accuracy
   * Applies contrast enhancement and sharpening (NO aggressive thresholding)
   */
  private async preprocessCanvasForOCR(
    canvas: HTMLCanvasElement,
    context: CanvasRenderingContext2D,
  ): Promise<void> {
    try {
      console.log("🎨 Preprocessing image for better OCR accuracy...");

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      // Step 1: Convert to grayscale and apply MILD contrast enhancement
      for (let i = 0; i < data.length; i += 4) {
        // Convert to grayscale using luminosity method
        const gray =
          0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

        // ⭐ CONSERVATIVE: Only mild contrast boost (down from 1.3 to 1.15)
        const contrast = 1.15; // Increase contrast by 15% only
        const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
        const enhanced = factor * (gray - 128) + 128;

        // Clamp values to 0-255
        const final = Math.max(0, Math.min(255, enhanced));

        // Set RGB channels to the same grayscale value
        data[i] = final; // R
        data[i + 1] = final; // G
        data[i + 2] = final; // B
        // Alpha channel (i+3) stays the same
      }

      // Step 2: Apply MILD sharpening filter (makes edges crisper but not harsh)
      // ⭐ CONSERVATIVE: Reduced kernel strength
      const sharpenKernel = [0, -0.5, 0, -0.5, 3, -0.5, 0, -0.5, 0];

      const tempData = new Uint8ClampedArray(data);
      const width = canvas.width;
      const height = canvas.height;

      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          let sum = 0;

          // Apply 3x3 kernel
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const idx = ((y + ky) * width + (x + kx)) * 4;
              const kernelIdx = (ky + 1) * 3 + (kx + 1);
              sum += tempData[idx] * sharpenKernel[kernelIdx];
            }
          }

          const idx = (y * width + x) * 4;
          const sharpened = Math.max(0, Math.min(255, sum));
          data[idx] = sharpened;
          data[idx + 1] = sharpened;
          data[idx + 2] = sharpened;
        }
      }

      // ⚠️ REMOVED Step 3: Binary thresholding - TOO AGGRESSIVE!
      // Preserves grayscale gradients for better OCR
      // Binary thresholding destroys subtle text details

      // Put the processed image data back to canvas
      context.putImageData(imageData, 0, 0);

      console.log(
        "✅ Image preprocessing completed: mild contrast + sharpening (preserved grayscale)",
      );
    } catch (error) {
      console.warn(
        "⚠️ Image preprocessing failed, using original image:",
        error,
      );
      // Continue with original image if preprocessing fails
    }
  }

  /**
   * Perform OCR on a canvas image using Tesseract.js
   */
  private async performOCROnImage(
    canvas: HTMLCanvasElement,
    pageNumber: number,
  ): Promise<{
    pageNumber: number;
    text: string;
    confidence: number;
  }> {
    try {
      console.log(`🔍 Performing OCR on page ${pageNumber}...`);

      if (!this.worker) {
        throw new Error("OCR worker not initialized");
      }

      // Convert canvas to image data
      const imageData = canvas.toDataURL("image/png");

      // Perform OCR
      const { data } = await this.worker.recognize(imageData);

      const extractedText = data.text || "";
      const confidence = data.confidence / 100 || 0; // Convert to 0-1 range

      console.log(
        `✅ OCR completed for page ${pageNumber}: ${extractedText.length} chars, confidence: ${Math.round(confidence * 100)}%`,
      );

      return {
        pageNumber,
        text: extractedText.trim(),
        confidence,
      };
    } catch (error) {
      console.error(`OCR failed for page ${pageNumber}:`, error);
      return {
        pageNumber,
        text: "",
        confidence: 0,
      };
    }
  }
  /**
   * Enhanced OCR processing with database-driven provider selection
   * ⭐ NEW: Uses providers configured in database (app_config table)
   */
  async processImageBasedPDF(file: File): Promise<OCRResult> {
    try {
      console.log("🚀 Starting DYNAMIC OCR processing (database-driven)...");

      // ⭐ NEW: Use DynamicOCRService instead of hardcoded HybridOCRService
      const dynamicResult = await DynamicOCRService.performOCR(file);

      console.log(`✅ Dynamic OCR completed:`, {
        provider: dynamicResult.providerName,
        method: dynamicResult.method,
        confidence: Math.round(dynamicResult.confidence * 100) + "%",
        textLength: dynamicResult.text.length,
        fallbackUsed: dynamicResult.fallbackUsed,
        processingTime: dynamicResult.processingTime + "ms",
      });

      // Convert DynamicOCRResult to OCRResult format
      return {
        text: dynamicResult.text,
        confidence: dynamicResult.confidence,
        isImageBased: true,
        pages: [
          {
            pageNumber: 1,
            text: dynamicResult.text,
            confidence: dynamicResult.confidence,
          },
        ],
      };
    } catch (error) {
      console.error("❌ Dynamic OCR failed:", error);

      // Fallback: Try basic Tesseract
      console.warn("⚠️ Falling back to basic Tesseract OCR...");
      try {
        return await this.extractTextFromImagePDF(file);
      } catch (tesseractError) {
        console.error("❌ Tesseract fallback also failed:", tesseractError);
      }

      // Return minimal result
      return {
        text: `Image-based PDF detected: ${file.name}\nOCR processing encountered an error.\nPlease provide a text-based PDF or manually enter candidate information.`,
        confidence: 0,
        isImageBased: true,
        pages: [],
      };
    } finally {
      // Clean up worker resources
      await this.cleanup();
    }
  }
  /**
   * Fallback processing for when primary OCR fails
   */
  private async fallbackImageProcessing(file: File): Promise<OCRResult> {
    console.log("🔄 Using fallback image processing...");

    // Extract basic file information
    const fileName = file.name;
    const fileSize = file.size;

    // ❌ DO NOT try ClientSidePDFParser for image PDFs - it only extracts PDF metadata garbage!
    // For image-based PDFs, ONLY OCR can extract real content

    console.warn(
      "⚠️ Primary OCR failed. This image-based PDF requires manual processing.",
    );

    // Generate informative placeholder
    const placeholderText = `
⚠️ OCR FAILED - Image-Based PDF Detected

File: ${fileName} (${(fileSize / 1024).toFixed(1)} KB)
Type: Scanned document without searchable text layer

❌ Automatic text extraction failed.

✅ Recommended Solutions:
1. Enable AI Mode and try again (better OCR processing)
2. Use Adobe Acrobat to add OCR text layer: File → Export to → Searchable Image (PDF)
3. Provide a higher quality scan (minimum 300 DPI, preferably 600 DPI)
4. Convert to text-based PDF or Word document
5. Manually enter candidate information

⚙️ Technical Details:
- This PDF contains only images (no text layer)
- OCR (Optical Character Recognition) failed to extract text
- Possible causes: Low scan quality, handwritten text, poor contrast

📝 Manual Entry Required:
Please extract these fields manually:
- Full Name (Họ tên)
- Email address  
- Phone (Số điện thoại)
- Address (Địa chỉ)
- Skills, Experience, Education
    `.trim();

    return {
      text: placeholderText,
      confidence: 0,
      isImageBased: true,
      pages: [
        {
          pageNumber: 1,
          text: placeholderText,
          confidence: 0,
        },
      ],
    };
  }

  /**
   * Validate OCR results quality
   */
  static validateOCRResult(result: OCRResult): {
    isValid: boolean;
    issues: string[];
    suggestions: string[];
  } {
    const issues: string[] = [];
    const suggestions: string[] = [];

    // ⭐ FIX: More lenient validation for Vietnamese CVs and image-based PDFs
    if (result.confidence < 0.3) {
      // Lowered from 0.5 to 0.3
      issues.push("Low OCR confidence - results may be inaccurate");
      suggestions.push(
        "Consider providing a higher quality PDF or text-based version",
      );
    }

    if (result.text.length < 20) {
      // Lowered from 100 to 20 characters
      issues.push("Very little text extracted from images");
      suggestions.push("Verify the PDF contains readable text and try again");
    }

    // Check for common OCR errors
    const commonErrors = [
      /[0O]{3,}/g, // Multiple zeros/Os (common OCR error)
      /[Il1]{3,}/g, // Multiple I/l/1 characters
      /[^\w\s@._-]{10,}/g, // Long sequences of special characters
    ];

    for (const pattern of commonErrors) {
      if (pattern.test(result.text)) {
        issues.push("Potential OCR recognition errors detected");
        suggestions.push("Review extracted text for accuracy");
        break;
      }
    }

    // ⭐ FIX: More realistic validation criteria for image-based Vietnamese PDFs
    const hasMinimalText = Boolean(
      result.text && result.text.trim().length >= 10,
    );
    const hasReasonableConfidence = result.confidence >= 0.2; // Lowered from 0.7 to 0.2
    const hasNoMajorIssues = !issues.some((issue) =>
      issue.includes("recognition errors"),
    );

    return {
      isValid: hasMinimalText && hasReasonableConfidence && hasNoMajorIssues,
      issues,
      suggestions,
    };
  }
}

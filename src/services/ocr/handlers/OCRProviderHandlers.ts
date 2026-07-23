/**
 * 🔍 OCR Provider Handlers
 *
 * Individual handlers for each OCR provider
 * Auto-register with OCRHandlerRegistry
 */

import { OCRHandlerRegistry, OCRHandler } from "../../core/OCRHandlerRegistry";
import { createWorker } from "tesseract.js";
import { PDFToImageService } from "../../pdfToImageService";

/**
 * Tesseract.js Handler
 */
const TesseractHandler: OCRHandler = {
  providerId: "tesseract",
  displayName: "Tesseract.js (Free)",
  requiredFields: [],

  validateConfig(_config: any) {
    // Tesseract doesn't need config validation
    return { valid: true };
  },

  async execute(file: File, _config: any) {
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
          scale: 2.0,
          maxPages: 3,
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
            const worker = await createWorker("vie", 1, {
              logger: (m) => {
                if (m.status === "recognizing text") {
                  console.log(
                    `📝 Page ${pageImage.pageNumber}: ${Math.round(m.progress * 100)}%`,
                  );
                }
              },
            });

            const result = await worker.recognize(pageImage.canvas);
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
          }
        }

        avgConfidence =
          pageImages.length > 0 ? avgConfidence / pageImages.length : 0;
      } else {
        // Direct image file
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

      const finalText = textResults.join("\n\n");

      if (!finalText.trim()) {
        throw new Error("No text extracted from any pages");
      }

      console.log(
        `🎯 Tesseract.js completed: ${finalText.length} chars, avg confidence: ${avgConfidence.toFixed(1)}%`,
      );

      return {
        text: finalText,
        confidence: avgConfidence / 100,
        method: "Enhanced Tesseract.js (PDF-to-Image)",
      };
    } catch (error) {
      console.error("Enhanced Tesseract.js error:", error);
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      throw new Error(`Enhanced Tesseract.js failed: ${errorMsg}`);
    }
  },
};

/**
 * CompDF Handler
 */
const CompDFHandler: OCRHandler = {
  providerId: "compdf",
  displayName: "CompDF AI OCR",
  requiredFields: ["publicKey", "secretKey"],

  validateConfig(config: any) {
    // Support both camelCase and snake_case for backward compatibility
    const publicKey = config.publicKey || config.public_key;
    const secretKey = config.secretKey || config.secret_key;

    if (!publicKey || !secretKey) {
      return { valid: false, error: "CompDF requires publicKey and secretKey" };
    }
    return { valid: true };
  },

  async execute(file: File, config: any) {
    console.log("🔍 Using CompDF API via backend proxy...");

    // Support both camelCase and snake_case
    const publicKey = config.publicKey || config.public_key;
    const secretKey = config.secretKey || config.secret_key;

    try {
      // Convert file to base64
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);

      let binary = "";
      const len = uint8Array.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(uint8Array[i]);
      }

      const base64 = btoa(binary);

      // ⚠️ Check file size: Vercel has 10MB limit, base64 increases size by ~33%
      // So we limit original file to 7MB (base64 will be ~9.3MB)
      const estimatedBase64Size = base64.length;
      const maxSize = 9 * 1024 * 1024; // 9MB to be safe

      if (estimatedBase64Size > maxSize) {
        console.warn(
          `⚠️ File too large for CompDF proxy: ${(estimatedBase64Size / 1024 / 1024).toFixed(2)}MB (max 9MB)`,
        );
        throw new Error(
          `File size ${(estimatedBase64Size / 1024 / 1024).toFixed(2)}MB exceeds CompDF proxy limit (9MB). Please use a smaller file or try Tesseract.`,
        );
      }

      // ✅ Use backend proxy to avoid CORS issue
      // Production: Vercel serverless function at /api/ocr/compdf
      // Development: Local server at localhost:3002
      const proxyEndpoint =
        import.meta.env.VITE_OCR_PROXY_URL ||
        (import.meta.env.PROD
          ? "/api/ocr/compdf"
          : "http://localhost:3002/ocr/compdf");

      console.log(
        `🔗 Using OCR proxy: ${proxyEndpoint} (file size: ${(estimatedBase64Size / 1024 / 1024).toFixed(2)}MB)`,
      );

      const response = await fetch(proxyEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          file: base64,
          publicKey,
          secretKey,
          output_format: "text",
          project_name: "HR",
        }),
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: response.statusText }));
        throw new Error(
          `CompDF proxy failed: ${errorData.error || response.statusText}`,
        );
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "CompDF processing failed");
      }

      const text = result.data?.text || result.data?.content || "";

      return {
        text,
        confidence: 0.9,
        method: "CompDF API (via proxy)",
      };
    } catch (error) {
      console.error("CompDF OCR error:", error);
      throw new Error(
        `CompDF processing failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  },
};

/**
 * OCR.space Handler
 */
const OCRSpaceHandler: OCRHandler = {
  providerId: "ocr_space",
  displayName: "OCR.space API",
  requiredFields: ["apiKey"],

  validateConfig(config: any) {
    // Support both camelCase and snake_case
    const apiKey = config.apiKey || config.api_key;

    if (!apiKey || apiKey.trim() === "") {
      return { valid: false, error: "OCR.space requires apiKey" };
    }
    return { valid: true };
  },

  async execute(file: File, config: any) {
    console.log("🔍 Using OCR.space API...");

    // Support both camelCase and snake_case
    const apiKey = config.apiKey || config.api_key;

    // Convert PDF to base64
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    let binary = "";
    const len = uint8Array.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }

    const base64Data = btoa(binary);

    // Create blob and check size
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

      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        const url = URL.createObjectURL(pdfBlob);
        const img = new Image();

        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = url;
        });

        const scale = Math.sqrt(1024 / fileSizeKB);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);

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
      }
    }

    // Call OCR.space API
    const formData = new FormData();
    formData.append("apikey", apiKey);
    formData.append("language", "eng");
    formData.append("isOverlayRequired", "false");
    formData.append("detectOrientation", "true");
    formData.append("scale", "true");
    formData.append("filetype", pdfBlob.type.includes("pdf") ? "PDF" : "JPG");
    formData.append("file", pdfBlob, file.name);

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
        confidence: 0.85,
        method: "OCR.space API",
      };
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error("OCR.space request timed out after 120 seconds");
      }

      throw error;
    }
  },
};

/**
 * Google Vision Handler
 */
const GoogleVisionHandler: OCRHandler = {
  providerId: "google_vision",
  displayName: "Google Cloud Vision",
  requiredFields: ["apiKey"],

  validateConfig(config: any) {
    if (!config.apiKey || config.apiKey.trim() === "") {
      return { valid: false, error: "Google Vision requires apiKey" };
    }
    return { valid: true };
  },

  async execute(file: File, config: any) {
    console.log("🔍 Using Google Cloud Vision API...");

    // Convert to base64
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    let binary = "";
    const len = uint8Array.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }

    const base64Image = btoa(binary);

    // Call Google Vision API
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${config.apiKey}`,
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
      confidence: 0.95,
      method: "Google Cloud Vision API",
    };
  },
};

// Auto-register all handlers
OCRHandlerRegistry.register(TesseractHandler);
OCRHandlerRegistry.register(CompDFHandler);
OCRHandlerRegistry.register(OCRSpaceHandler);
OCRHandlerRegistry.register(GoogleVisionHandler);

console.log(
  "✅ OCR Handlers registered:",
  OCRHandlerRegistry.getRegisteredProviders(),
);

export {
  TesseractHandler,
  CompDFHandler,
  OCRSpaceHandler,
  GoogleVisionHandler,
};

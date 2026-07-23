/**
 * 🚀 PDF-to-Image OCR Service
 *
 * Giải quyết vấn đề Tesseract không đọc PDF trực tiếp bằng cách:
 * 1. Convert PDF pages thành Canvas/Image sử dụng PDF.js
 * 2. Gửi image cho Tesseract.js để OCR
 * 3. Kết hợp text từ tất cả pages
 */

import * as pdfjsLib from "pdfjs-dist";
import { createWorker } from "tesseract.js";

// Set up PDF.js worker - Updated to version 5.4.296 to match package.json
// Added timestamp to force cache refresh
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.4.296/build/pdf.worker.min.mjs?v=${Date.now()}`;

export interface PDFOCRResult {
  text: string;
  confidence: number;
  pagesProcessed: number;
  processingTime: number;
  method: string;
}

export class PDFToImageOCRService {
  /**
   * Main method: Convert PDF to images and OCR each page
   */
  static async processPDFWithTesseract(
    file: File,
    language: string = "vie",
    maxPages: number = 10,
  ): Promise<PDFOCRResult> {
    const startTime = Date.now();

    console.log(`🚀 Starting PDF-to-Image OCR processing for: ${file.name}`);
    console.log(`📄 File size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);

    try {
      // Step 1: Load PDF
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const numPages = Math.min(pdf.numPages, maxPages);

      console.log(
        `📑 PDF has ${pdf.numPages} pages, processing first ${numPages} pages`,
      );

      // Step 2: Initialize Tesseract worker
      const worker = await createWorker(language, 1, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            console.log(
              `🔍 Tesseract Progress: ${Math.round(m.progress * 100)}%`,
            );
          }
        },
      });

      const allTexts: string[] = [];
      let totalConfidence = 0;

      // Step 3: Process each page
      for (let pageNum = 1; pageNum <= numPages; pageNum++) {
        console.log(`🔄 Processing page ${pageNum}/${numPages}...`);

        try {
          // Get page and render to canvas
          const page = await pdf.getPage(pageNum);
          const canvas = await this.renderPageToCanvas(page);

          // OCR the canvas
          const result = await worker.recognize(canvas);
          const pageText = result.data.text.trim();
          const confidence = result.data.confidence / 100;

          if (pageText.length > 0) {
            allTexts.push(`--- Page ${pageNum} ---\n${pageText}`);
            totalConfidence += confidence;
            console.log(
              `✅ Page ${pageNum}: ${pageText.length} chars, confidence: ${Math.round(confidence * 100)}%`,
            );
          } else {
            console.log(`⚠️ Page ${pageNum}: No text found`);
          }
        } catch (pageError) {
          console.error(`❌ Error processing page ${pageNum}:`, pageError);
          allTexts.push(`--- Page ${pageNum} ---\n[Error processing page]`);
        }
      }

      // Step 4: Cleanup and return results
      await worker.terminate();

      const finalText = allTexts.join("\n\n");
      const avgConfidence = numPages > 0 ? totalConfidence / numPages : 0;
      const processingTime = Date.now() - startTime;

      console.log(
        `✅ PDF OCR completed: ${finalText.length} chars in ${processingTime}ms`,
      );

      return {
        text: finalText,
        confidence: avgConfidence,
        pagesProcessed: numPages,
        processingTime,
        method: "PDF-to-Image + Tesseract.js",
      };
    } catch (error) {
      console.error("❌ PDF-to-Image OCR failed:", error);
      throw new Error(
        `PDF-to-Image OCR failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Render PDF page to Canvas with high DPI for better OCR
   */
  private static async renderPageToCanvas(
    page: any,
  ): Promise<HTMLCanvasElement> {
    // High DPI for better OCR accuracy
    const scale = 2.0;
    const viewport = page.getViewport({ scale });

    // Create canvas
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not get canvas context");
    }

    canvas.height = viewport.height;
    canvas.width = viewport.width;

    // Render page to canvas
    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    await page.render(renderContext).promise;

    return canvas;
  }

  /**
   * Quick validation: Check if PDF is likely image-based vs text-based
   */
  static async isPDFImageBased(file: File): Promise<boolean> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      // Check first page only for performance
      const page = await pdf.getPage(1);

      // Get text content
      const textContent = await page.getTextContent();
      const hasSignificantText = textContent.items.length > 5;

      console.log(
        `📋 PDF text analysis: ${textContent.items.length} text items found`,
      );

      return !hasSignificantText;
    } catch (error) {
      console.warn(
        "❌ Could not analyze PDF type, assuming image-based:",
        error,
      );
      return true; // Assume image-based if analysis fails
    }
  }

  /**
   * Optimized method: Only use PDF-to-Image OCR for image-based PDFs
   */
  static async smartPDFOCR(
    file: File,
    language: string = "vie",
  ): Promise<PDFOCRResult | null> {
    // Quick check if PDF needs OCR
    const isImageBased = await this.isPDFImageBased(file);

    if (!isImageBased) {
      console.log("📄 PDF appears to be text-based, skipping image OCR");
      return null;
    }

    console.log("🖼️ PDF appears to be image-based, using PDF-to-Image OCR");
    return await this.processPDFWithTesseract(file, language);
  }
}

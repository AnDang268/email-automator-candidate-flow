/**
 * OCR Service for handling image-based PDFs
 * Provides optical character recognition functionality for PDF files that contain images instead of text
 */

import { createWorker } from 'tesseract.js';
import { UnicodeSanitizer } from '../utils/unicodeSanitizer';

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
      console.log("🔍 Initializing Tesseract OCR worker...");
      this.worker = await createWorker('eng');
      console.log("✅ OCR worker initialized");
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
   */
  static isImageBasedPDF(extractedText: string): boolean {
    // If we have very little text or mostly non-readable characters, likely image-based
    const cleanText = extractedText.trim();
    
    if (cleanText.length < 30) {
      console.log("🖼️ Very little text extracted - likely image-based PDF");
      return true;
    }

    // IMPROVED: Better detection for image-based PDFs
    // Count actual readable characters vs unreadable/garbled characters
    const readableChars = cleanText.match(/[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ0-9\s\.,;:!?\-\(\)\[\]@_\/\\=+"'`~#$%&*<>{}|]/g) || [];
    const totalChars = cleanText.length;
    const readableRatio = readableChars.length / totalChars;

    // More lenient threshold - if we have substantial content, it's likely text-based
    const hasSubstantialContent = cleanText.length > 1000;
    const readableThreshold = hasSubstantialContent ? 0.4 : 0.6;

    if (readableRatio < readableThreshold) {
      console.log(`🖼️ Low readable character ratio (${Math.round(readableRatio * 100)}%) - likely image-based PDF`);
      return true;
    }

    // Check for meaningful words - more lenient for Vietnamese
    const words = cleanText.split(/\s+/).filter(word => word.length > 2);
    const meaningfulWords = words.filter(word => {
      // Accept words with letters (including Vietnamese), numbers, or common CV terms
      return /[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(word) ||
             /^\d+$/.test(word) || // Pure numbers like years, phone numbers
             /^[a-zA-Z]+\d+/.test(word) || // Mixed like "JavaScript", "PHP7"
             ['email', 'gmail', 'com', 'org', 'net', 'edu', 'linkedin', 'github'].some(term => word.toLowerCase().includes(term));
    });
    
    if (meaningfulWords.length < 3 || meaningfulWords.length / words.length < 0.4) {
      console.log(`🖼️ Too few meaningful words (${meaningfulWords.length}/${words.length}) - likely image-based PDF`);
      return true;
    }

    // ENHANCED: Check for common PDF extraction artifacts that indicate garbled text
    const artifactPatterns = [
      /[A-Z]{3,}\s[A-Z]{3,}/g, // Excessive uppercase sequences
      /\b[a-z]{1,2}[A-Z]{1,2}[a-z]{1,2}\b/g, // Mixed case artifacts like "miMGy"
      /^\s*[\d\s\.]+\s*$/g, // Lines with only numbers and dots
      /[^\w\s\.,;:!?\-\(\)\[\]@_àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]{5,}/g // Long sequences of special chars
    ];
    
    let artifactCount = 0;
    artifactPatterns.forEach(pattern => {
      const matches = cleanText.match(pattern) || [];
      artifactCount += matches.length;
    });
    
    if (artifactCount > 10 && artifactCount / words.length > 0.2) {
      console.log(`🖼️ High artifact ratio detected (${artifactCount} artifacts) - likely image-based PDF`);
      return true;
    }

    console.log(`📄 Text-based PDF detected - readable ratio: ${Math.round(readableRatio * 100)}%, meaningful words: ${meaningfulWords.length}/${words.length}`);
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
      const pages: Array<{ pageNumber: number; text: string; confidence: number }> = [];
      let totalText = "";
      let totalConfidence = 0;

      for (let i = 0; i < images.length; i++) {
        try {
          console.log(`🔍 Processing page ${i + 1}/${images.length}...`);
          
          const pageResult = await this.performOCROnImage(images[i], i + 1);
          pages.push(pageResult);
          
          totalText += pageResult.text + "\n\n";
          totalConfidence += pageResult.confidence;
          
          console.log(`✅ Page ${i + 1} processed: ${pageResult.text.length} chars, confidence: ${Math.round(pageResult.confidence * 100)}%`);
        } catch (pageError) {
          console.warn(`⚠️ Failed to process page ${i + 1}:`, pageError);
          pages.push({
            pageNumber: i + 1,
            text: "",
            confidence: 0
          });
        }
      }

      const averageConfidence = pages.length > 0 ? totalConfidence / pages.length : 0;
      
      // Clean and sanitize the extracted text
      const cleanedText = UnicodeSanitizer.sanitizeExtractedText(totalText.trim());

      console.log(`✅ OCR processing completed: ${cleanedText.length} characters extracted`);

      return {
        text: cleanedText,
        confidence: averageConfidence,
        isImageBased: true,
        pages
      };

    } catch (error) {
      console.error("❌ OCR processing failed:", error);
      throw new Error(`OCR processing failed: ${error.message}`);
    }
  }
  /**
   * Convert PDF pages to images using PDF.js (browser-based approach)
   */
  private async convertPDFToImages(file: File): Promise<HTMLCanvasElement[]> {
    try {
      console.log("🖼️ Converting PDF to images...");
      
      // Import PDF.js dynamically
      const pdfjsLib = await import('pdfjs-dist');
      
      // Set up worker
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      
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
          
          // Set up viewport and canvas
          const scale = 2.0; // Higher scale for better OCR quality
          const viewport = page.getViewport({ scale });
          
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          
          if (!context) {
            throw new Error(`Could not get canvas context for page ${pageNum}`);
          }
          
          canvas.height = viewport.height;
          canvas.width = viewport.width;
            // Render page to canvas
          const renderContext = {
            canvasContext: context,
            viewport: viewport,
            canvas: canvas
          };
          
          await page.render(renderContext).promise;
          canvases.push(canvas);
          
          console.log(`✅ Page ${pageNum} converted to canvas`);
          
        } catch (pageError) {
          console.warn(`⚠️ Failed to convert page ${pageNum}:`, pageError);
        }
      }
      
      return canvases;

    } catch (error) {
      console.error("Failed to convert PDF to images:", error);
      
      // Fallback: create a placeholder canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        canvas.width = 794;
        canvas.height = 1123;
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'black';
        ctx.font = '16px Arial';
        ctx.fillText('PDF conversion failed', 50, 50);
        ctx.fillText(`File: ${file.name}`, 50, 80);
        
        return [canvas];
      }
      
      return [];
    }
  }
  /**
   * Perform OCR on a canvas image using Tesseract.js
   */
  private async performOCROnImage(canvas: HTMLCanvasElement, pageNumber: number): Promise<{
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
      const imageData = canvas.toDataURL('image/png');
      
      // Perform OCR
      const { data } = await this.worker.recognize(imageData);
      
      const extractedText = data.text || "";
      const confidence = data.confidence / 100 || 0; // Convert to 0-1 range
      
      console.log(`✅ OCR completed for page ${pageNumber}: ${extractedText.length} chars, confidence: ${Math.round(confidence * 100)}%`);

      return {
        pageNumber,
        text: extractedText.trim(),
        confidence
      };

    } catch (error) {
      console.error(`OCR failed for page ${pageNumber}:`, error);
      return {
        pageNumber,
        text: "",
        confidence: 0
      };
    }
  }
  /**
   * Enhanced OCR processing with multiple fallback strategies
   */
  async processImageBasedPDF(file: File): Promise<OCRResult> {
    try {
      console.log("🚀 Starting enhanced image-based PDF processing...");

      // Strategy 1: Try direct OCR
      try {
        const ocrResult = await this.extractTextFromImagePDF(file);
        if (ocrResult.text.length > 100 && ocrResult.confidence > 0.7) {
          console.log("✅ Direct OCR successful");
          return ocrResult;
        }
      } catch (ocrError) {
        console.warn("⚠️ Direct OCR failed, trying fallback methods...", ocrError);
      }

      // Strategy 2: Try alternative processing
      const fallbackResult = await this.fallbackImageProcessing(file);
      
      return fallbackResult;

    } catch (error) {
      console.error("❌ All OCR strategies failed:", error);
      
      // Return minimal result
      return {
        text: `Image-based PDF detected: ${file.name}\nOCR processing encountered an error.\nPlease provide a text-based PDF or manually enter candidate information.`,
        confidence: 0,
        isImageBased: true,
        pages: []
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
    
    // Try to extract any embedded text first
    try {
      const { ClientSidePDFParser } = await import('./clientSidePDFParser');
      const extractedText = await ClientSidePDFParser.extractTextFromPDF(file);
      
      if (extractedText && extractedText.length > 50) {
        console.log("✅ Found some embedded text in image PDF");
        return {
          text: UnicodeSanitizer.sanitizeExtractedText(extractedText),
          confidence: 0.6,
          isImageBased: true,
          pages: [{
            pageNumber: 1,
            text: extractedText,
            confidence: 0.6
          }]
        };
      }
    } catch (error) {
      console.warn("Could not extract embedded text:", error);
    }

    // Generate informative placeholder
    const placeholderText = `
OCR Notice: Image-based PDF Detected

File Information:
- Name: ${fileName}
- Size: ${(fileSize / 1024).toFixed(1)} KB
- Type: Image-based PDF

To process this CV, you have these options:
1. Convert the PDF to a text-based format
2. Manually enter the candidate information
3. Use a different CV file format

Common information to extract manually:
- Full Name (Họ tên)
- Email address
- Phone number (Số điện thoại)
- Address (Địa chỉ)
- Skills and experience
- Education background
    `.trim();

    return {
      text: placeholderText,
      confidence: 0,
      isImageBased: true,
      pages: [{
        pageNumber: 1,
        text: placeholderText,
        confidence: 0
      }]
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

    if (result.confidence < 0.5) {
      issues.push("Low OCR confidence - results may be inaccurate");
      suggestions.push("Consider providing a higher quality PDF or text-based version");
    }

    if (result.text.length < 100) {
      issues.push("Very little text extracted from images");
      suggestions.push("Verify the PDF contains readable text and try again");
    }

    // Check for common OCR errors
    const commonErrors = [
      /[0O]{3,}/g,  // Multiple zeros/Os (common OCR error)
      /[Il1]{3,}/g, // Multiple I/l/1 characters
      /[^\w\s@._-]{10,}/g // Long sequences of special characters
    ];

    for (const pattern of commonErrors) {
      if (pattern.test(result.text)) {
        issues.push("Potential OCR recognition errors detected");
        suggestions.push("Review extracted text for accuracy");
        break;
      }
    }

    return {
      isValid: issues.length === 0 && result.confidence > 0.7,
      issues,
      suggestions
    };
  }
}

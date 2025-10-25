/**
 * 🖼️ PDF to Image Service
 * 
 * Converts PDF pages to images for OCR processing
 * Uses PDF.js (pdfjs-dist) to render PDF pages as canvas/images
 * Compatible with browser environment
 */

import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

// Configure PDF.js worker (important for browser compatibility)
// Updated to version 5.4.296 to match package.json
// Added timestamp to force cache refresh
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.4.296/build/pdf.worker.min.mjs?v=${Date.now()}`;
}

export interface PDFPageImage {
  pageNumber: number;
  imageData: ImageData;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface PDFToImageOptions {
  scale?: number;        // Default: 2.0 (higher = better quality but slower)
  maxPages?: number;     // Default: 5 (limit pages for performance)
  quality?: number;      // Default: 0.9 (JPEG quality if converting to blob)
  format?: 'canvas' | 'imagedata' | 'blob';  // Default: 'imagedata'
}

export class PDFToImageService {
  
  /**
   * Convert PDF file to array of images (one per page)
   */
  static async convertPDFToImages(
    file: File, 
    options: PDFToImageOptions = {}
  ): Promise<PDFPageImage[]> {
    const {
      scale = 2.0,
      maxPages = 5,
      format = 'imagedata'
    } = options;
    
    console.log(`🖼️ Converting PDF to images: ${file.name} (${file.size} bytes)`);
    console.log(`📐 Settings: scale=${scale}, maxPages=${maxPages}, format=${format}`);
    
    try {
      // Step 1: Load PDF document
      const arrayBuffer = await file.arrayBuffer();
      const pdf: PDFDocumentProxy = await pdfjsLib.getDocument({
        data: arrayBuffer,
        verbosity: 0 // Suppress PDF.js console logs
      }).promise;
      
      const totalPages = Math.min(pdf.numPages, maxPages);
      console.log(`📄 PDF loaded: ${totalPages}/${pdf.numPages} pages will be processed`);
      
      const pageImages: PDFPageImage[] = [];
      
      // Step 2: Process each page
      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        console.log(`🔄 Processing page ${pageNum}/${totalPages}...`);
        
        try {
          const page: PDFPageProxy = await pdf.getPage(pageNum);
          const pageImage = await this.renderPageToImage(page, pageNum, scale);
          pageImages.push(pageImage);
          
          console.log(`✅ Page ${pageNum} converted: ${pageImage.width}x${pageImage.height}px`);
          
        } catch (pageError) {
          console.error(`❌ Failed to process page ${pageNum}:`, pageError);
          // Continue with other pages
        }
      }
      
      console.log(`🎯 PDF conversion completed: ${pageImages.length} images ready for OCR`);
      return pageImages;
      
    } catch (error) {
      console.error(`❌ PDF to image conversion failed:`, error);
      throw new Error(`Failed to convert PDF to images: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  /**
   * Render single PDF page to image
   */
  private static async renderPageToImage(
    page: PDFPageProxy, 
    pageNumber: number, 
    scale: number
  ): Promise<PDFPageImage> {
    
    // Get page dimensions
    const viewport = page.getViewport({ scale });
    
    // Create canvas
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    if (!context) {
      throw new Error('Failed to get 2D context from canvas');
    }
    
    // Set canvas size
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    
    // Render PDF page to canvas
    const renderContext = {
      canvasContext: context,
      viewport: viewport,
      intent: 'display' as const,
      // Optimize for text rendering
      renderInteractiveForms: false,
      optionalContentConfigPromise: undefined
    };
    
    await page.render(renderContext).promise;
    
    // Get image data from canvas
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    
    return {
      pageNumber,
      imageData,
      canvas,
      width: canvas.width,
      height: canvas.height
    };
  }
  
  /**
   * Convert canvas to blob for API submission
   */
  static async canvasToBlob(canvas: HTMLCanvasElement, quality: number = 0.9): Promise<Blob> {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to convert canvas to blob'));
        }
      }, 'image/png', quality);
    });
  }
  
  /**
   * Convert ImageData to File object for Tesseract
   */
  static imageDataToFile(imageData: ImageData, fileName: string = 'page.png'): File {
    // Create canvas from ImageData
    const canvas = document.createElement('canvas');
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    // Convert to blob then File
    return new Promise<File>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], fileName, { type: 'image/png' });
          resolve(file);
        } else {
          reject(new Error('Failed to create file from canvas'));
        }
      }, 'image/png');
    }) as unknown as File; // Type assertion for immediate return
  }
  
  /**
   * Estimate processing time based on PDF size and page count
   */
  static estimateProcessingTime(fileSize: number, pageCount: number): number {
    // Rough estimates in seconds
    const baseTime = 2; // Base overhead
    const sizeTime = fileSize / (1024 * 1024) * 1.5; // 1.5s per MB
    const pageTime = pageCount * 3; // 3s per page for OCR
    
    return Math.ceil(baseTime + sizeTime + pageTime);
  }
  
  /**
   * Check if PDF is likely image-based (needs OCR)
   */
  static async isImageBasedPDF(file: File): Promise<boolean> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({
        data: arrayBuffer,
        verbosity: 0
      }).promise;
      
      // Check first page for text content
      const page = await pdf.getPage(1);
      const textContent = await page.getTextContent();
      
      // If very little text found, likely image-based
      const totalChars = textContent.items.reduce((sum, item) => {
        return sum + ('str' in item ? item.str.length : 0);
      }, 0);
      
      console.log(`📊 PDF text analysis: ${totalChars} characters found on page 1`);
      
      // Threshold: less than 50 characters = likely image-based
      return totalChars < 50;
      
    } catch (error) {
      console.error('Failed to analyze PDF text content:', error);
      // Assume image-based if analysis fails
      return true;
    }
  }
}
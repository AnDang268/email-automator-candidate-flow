/**
 * 🚀 JSON-BASED PDF EXTRACTOR
 * 
 * Giải pháp tối ưu: Extract PDF content trực tiếp dưới dạng JSON
 * Không cần chuyển binary, parsing hiệu quả hơn nhiều
 */

import * as pdfjsLib from 'pdfjs-dist';
// import { VietnameseCVExtractor, VietnameseCVData } from './vietnameseCVExtractor'; // Reserved for future use
// import { FixedVietnameseCVExtractor } from './fixedVietnameseCVExtractor'; // Reserved for future use
import { UniversalCVExtractor } from './universalCVExtractor';

// Configure PDF.js worker - Updated to version 5.4.296 to match package.json
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.4.296/build/pdf.worker.min.mjs?v=${Date.now()}`;

export interface PDFTextItem {
  str: string;
  dir: string;
  width: number;
  height: number;
  transform: number[];
  fontName: string;
  hasEOL: boolean;
}

export interface PDFPageContent {
  pageNumber: number;
  items: PDFTextItem[];
  styles: Record<string, { fontName?: string; fontSize?: number; [key: string]: unknown }>;
  text: string;
  cleanText: string;
}

export interface JSONPDFResult {
  success: boolean;
  pages: PDFPageContent[];
  fullText: string;
  cleanedText: string;
  metadata: {
    pageCount: number;
    fonts: string[];
    hasVietnameseChars: boolean;
    textItemsCount: number;
    totalCharacters: number;
    cleanedCharacters: number;
  };
  extraction_method: string;
  confidence: number;
}

export class JSONPDFExtractor {
  /**
   * 🎯 MAIN EXTRACTION: Extract PDF as structured JSON data
   */
  static async extractPDFAsJSON(file: File): Promise<JSONPDFResult> {
    console.log(`📑 Starting JSON-based PDF extraction for: ${file.name}`);
    
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDocument = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      console.log(`📄 PDF loaded - ${pdfDocument.numPages} pages`);
      
      const pages: PDFPageContent[] = [];
      const allFonts = new Set<string>();
      let fullText = '';
      let totalTextItems = 0;
      
      // Extract each page as structured data
      for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
        console.log(`🔍 Processing page ${pageNum}/${pdfDocument.numPages}`);
        
        const page = await pdfDocument.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        // Build structured page data
        const pageData: PDFPageContent = {
          pageNumber: pageNum,
          items: textContent.items as PDFTextItem[],
          styles: textContent.styles,
          text: '',
          cleanText: ''
        };
        
        // Extract fonts and build text
        let pageText = '';
        for (const item of pageData.items) {
          if ('fontName' in item) {
            allFonts.add(item.fontName);
            pageText += item.str + (item.hasEOL ? '\n' : ' ');
            totalTextItems++;
          }
        }
        
        pageData.text = pageText;
        pageData.cleanText = this.cleanExtractedText(pageText);
        
        pages.push(pageData);
        fullText += pageText + '\n';
      }
      
      // Clean and optimize full text
      const cleanedText = this.cleanExtractedText(fullText);
      const vietnameseChars = (cleanedText.match(/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi) || []).length;
      
      const result: JSONPDFResult = {
        success: true,
        pages,
        fullText,
        cleanedText,
        metadata: {
          pageCount: pdfDocument.numPages,
          fonts: Array.from(allFonts),
          hasVietnameseChars: vietnameseChars > 0,
          textItemsCount: totalTextItems,
          totalCharacters: fullText.length,
          cleanedCharacters: cleanedText.length
        },
        extraction_method: 'json-structured',
        confidence: this.calculateConfidence(cleanedText, totalTextItems, vietnameseChars)
      };
      
      console.log(`✅ JSON extraction successful:`, {
        pages: result.metadata.pageCount,
        textItems: result.metadata.textItemsCount,
        characters: result.metadata.cleanedCharacters,
        confidence: Math.round(result.confidence * 100) + '%',
        vietnameseChars,
        fonts: result.metadata.fonts.length
      });
      
      return result;
      
    } catch (error) {
      console.error('❌ JSON PDF extraction failed:', error);
      
      return {
        success: false,
        pages: [],
        fullText: '',
        cleanedText: '',
        metadata: {
          pageCount: 0,
          fonts: [],
          hasVietnameseChars: false,
          textItemsCount: 0,
          totalCharacters: 0,
          cleanedCharacters: 0
        },
        extraction_method: 'json-failed',
        confidence: 0
      };
    }
  }

  /**
   * 🚀 OPTIMIZED CV EXTRACTION using JSON data
   */
  static async extractCVFromJSON(file: File): Promise<{
    success: boolean;
    cvData?: VietnameseCVData;
    jsonResult?: JSONPDFResult;
    errors: string[];
  }> {
    console.log(`🎯 Starting optimized CV extraction for: ${file.name}`);
    
    try {
      // Step 1: Extract PDF as JSON
      const jsonResult = await this.extractPDFAsJSON(file);
      
      if (!jsonResult.success || jsonResult.cleanedText.length < 50) {
        return {
          success: false,
          jsonResult,
          errors: ['JSON extraction failed or insufficient text content']
        };
      }
      
      // Step 2: Apply UNIVERSAL CV extraction (English + Vietnamese)
      const cvData = UniversalCVExtractor.extractCandidateInfo(
        jsonResult.cleanedText, 
        file.name
      );
      
      if (!cvData) {
        return {
          success: false,
          jsonResult,
          errors: ['Could not extract candidate information from PDF content']
        };
      }
      
      // Step 3: Enhance CV data with JSON metadata
      const enhancedCvData: VietnameseCVData = {
        ...cvData,
        extractedText: jsonResult.cleanedText // Use cleaned text instead of raw
      };
      
      console.log(`✅ Optimized CV extraction successful:`, {
        name: enhancedCvData.full_name,
        email: enhancedCvData.email,
        phone: enhancedCvData.phone,
        extractionMethod: jsonResult.extraction_method,
        confidence: Math.round(jsonResult.confidence * 100) + '%',
        textLength: jsonResult.metadata.cleanedCharacters
      });
      
      return {
        success: true,
        cvData: enhancedCvData,
        jsonResult,
        errors: []
      };
      
    } catch (error: unknown) {
      const err = error as Error;
      console.error('❌ Optimized CV extraction failed:', err);
      
      return {
        success: false,
        errors: [`Extraction failed: ${err.message}`]
      };
    }
  }

  /**
   * 🧹 SMART TEXT CLEANING for JSON-extracted content
   */
  private static cleanExtractedText(rawText: string): string {
    if (!rawText) return '';
    
    let cleaned = rawText;
    
    // Step 1: Remove PDF artifacts and metadata
    cleaned = cleaned
      .replace(/\s*\n\s*\n\s*/g, '\n\n') // Normalize line breaks
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9\n]/g, ' ') // Keep only printable + Vietnamese
      .trim();
    
    // Step 2: Remove common PDF metadata patterns
    const metadataPatterns = [
      /Page \d+ of \d+/gi,
      /Microsoft Word/gi,
      /Times New Roman/gi,
      /Arial/gi,
      /Calibri/gi,
      /\d{2}\/\d{2}\/\d{4}/g, // Remove standalone dates
    ];
    
    for (const pattern of metadataPatterns) {
      cleaned = cleaned.replace(pattern, ' ');
    }
    
    // Step 3: Clean excessive whitespace again
    cleaned = cleaned
      .replace(/\s+/g, ' ')
      .replace(/\s*\n\s*/g, '\n')
      .trim();
    
    // Step 4: Extract meaningful content blocks
    const meaningfulBlocks = cleaned
      .split(/\n+/)
      .filter(block => {
        const trimmed = block.trim();
        return trimmed.length > 3 && 
               !/^\d+$/.test(trimmed) && // Skip pure numbers
               !/^[^\w\s]+$/.test(trimmed) && // Skip pure symbols
               trimmed.split(' ').length > 1; // Must have multiple words
      })
      .join('\n');
    
    console.log(`🧹 Text cleaning: ${rawText.length} → ${meaningfulBlocks.length} characters`);
    
    return meaningfulBlocks;
  }

  /**
   * 📊 CALCULATE CONFIDENCE based on extraction quality
   */
  private static calculateConfidence(
    cleanedText: string, 
    textItems: number, 
    vietnameseChars: number
  ): number {
    let confidence = 0.1; // Base confidence
    
    // Text length factor
    if (cleanedText.length > 1000) confidence += 0.3;
    else if (cleanedText.length > 500) confidence += 0.2;
    else if (cleanedText.length > 100) confidence += 0.1;
    
    // Text items factor (structured text)
    if (textItems > 100) confidence += 0.2;
    else if (textItems > 50) confidence += 0.15;
    else if (textItems > 20) confidence += 0.1;
    
    // Vietnamese content bonus
    if (vietnameseChars > 50) confidence += 0.2;
    else if (vietnameseChars > 20) confidence += 0.1;
    
    // Check for common CV indicators
    const cvIndicators = [
      /(?:email|e-mail)/i,
      /(?:phone|điện thoại|sđt)/i,
      /(?:experience|kinh nghiệm)/i,
      /(?:education|học vấn)/i,
      /(?:skills|kỹ năng)/i
    ];
    
    const foundIndicators = cvIndicators.filter(pattern => 
      pattern.test(cleanedText)
    ).length;
    
    confidence += foundIndicators * 0.05; // 0.05 per indicator
    
    // Readable content factor
    const words = cleanedText.split(/\s+/).filter(word => word.length > 1);
    const readabilityRatio = words.length / Math.max(cleanedText.length / 5, 1);
    
    if (readabilityRatio > 0.15) confidence += 0.1;
    
    // Cap at 1.0
    return Math.min(confidence, 1.0);
  }

  /**
   * 🔍 ANALYZE PDF STRUCTURE for debugging
   */
  static async analyzePDFStructure(file: File): Promise<{
    fonts: string[];
    pageTexts: string[];
    textItems: number;
    hasSelectableText: boolean;
    suggestedMethod: 'json' | 'ocr' | 'hybrid';
    analysis: string[];
  }> {
    console.log(`🔍 Analyzing PDF structure for: ${file.name}`);
    
    try {
      const jsonResult = await this.extractPDFAsJSON(file);
      
      const analysis: string[] = [];
      
      // Analyze fonts
      if (jsonResult.metadata.fonts.length === 0) {
        analysis.push('❌ No fonts detected - likely image-based PDF');
      } else {
        analysis.push(`✅ Detected ${jsonResult.metadata.fonts.length} fonts: ${jsonResult.metadata.fonts.slice(0, 3).join(', ')}`);
      }
      
      // Analyze text content
      if (jsonResult.metadata.textItemsCount === 0) {
        analysis.push('❌ No text items found - definitely image-based');
      } else {
        analysis.push(`✅ Found ${jsonResult.metadata.textItemsCount} text items`);
      }
      
      // Analyze Vietnamese content
      if (jsonResult.metadata.hasVietnameseChars) {
        analysis.push('✅ Vietnamese characters detected');
      } else {
        analysis.push('ℹ️ No Vietnamese characters (may be English CV or poor extraction)');
      }
      
      // Suggest processing method
      let suggestedMethod: 'json' | 'ocr' | 'hybrid' = 'json';
      
      if (jsonResult.metadata.textItemsCount === 0) {
        suggestedMethod = 'ocr';
        analysis.push('📋 Recommendation: Use OCR processing');
      } else if (jsonResult.metadata.textItemsCount < 10 && jsonResult.metadata.cleanedCharacters < 100) {
        suggestedMethod = 'hybrid';
        analysis.push('📋 Recommendation: Use hybrid JSON + OCR processing');
      } else {
        analysis.push('📋 Recommendation: JSON extraction is sufficient');
      }
      
      return {
        fonts: jsonResult.metadata.fonts,
        pageTexts: jsonResult.pages.map(p => p.cleanText.substring(0, 200)),
        textItems: jsonResult.metadata.textItemsCount,
        hasSelectableText: jsonResult.metadata.textItemsCount > 0,
        suggestedMethod,
        analysis
      };
      
    } catch (error: unknown) {
      const err = error as Error;
      return {
        fonts: [],
        pageTexts: [],
        textItems: 0,
        hasSelectableText: false,
        suggestedMethod: 'ocr',
        analysis: [`❌ Analysis failed: ${err.message}`]
      };
    }
  }
}

export default JSONPDFExtractor;
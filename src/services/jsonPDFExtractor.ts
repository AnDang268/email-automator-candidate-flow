/**
 * 🚀 JSON-BASED PDF EXTRACTOR
 * 
 * Giải pháp tối ưu: Extract PDF content using pdf-parse library
 * Simpler API, better text extraction for normal PDFs
 */

import pdfParse from 'pdf-parse';
// import { VietnameseCVExtractor, VietnameseCVData } from './vietnameseCVExtractor'; // Reserved for future use
// import { FixedVietnameseCVExtractor } from './fixedVietnameseCVExtractor'; // Reserved for future use
import { UniversalCVExtractor } from './universalCVExtractor';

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
   * 🎯 MAIN EXTRACTION: Extract PDF as structured JSON data using pdf-parse
   */
  static async extractPDFAsJSON(file: File): Promise<JSONPDFResult> {
    console.log(`📑 Starting pdf-parse extraction for: ${file.name}`);
    
    try {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      
      // Use pdf-parse for simpler text extraction
      const pdfData = await pdfParse(buffer);
      
      console.log(`📄 PDF loaded - ${pdfData.numpages} pages`);
      
      // pdf-parse returns simplified text, we'll create a single page structure
      const fullText = pdfData.text;
      const cleanedText = this.cleanExtractedText(fullText);
      const vietnameseChars = (cleanedText.match(/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi) || []).length;
      
      // Create page structures for compatibility
      const pages: PDFPageContent[] = [];
      
      // pdf-parse doesn't provide per-page text, so we create a single logical page
      // or distribute text intelligently across pages if needed
      if (pdfData.numpages === 1 || fullText.length < 100) {
        // Single page or very short text - keep as one page
        pages.push({
          pageNumber: 1,
          items: [],
          styles: {},
          text: fullText,
          cleanText: cleanedText
        });
      } else {
        // For multi-page PDFs, split text at natural boundaries
        const approximateCharsPerPage = Math.ceil(fullText.length / pdfData.numpages);
        let currentPos = 0;
        
        for (let i = 0; i < pdfData.numpages; i++) {
          let endPos: number;
          
          if (i === pdfData.numpages - 1) {
            // Last page gets all remaining text
            endPos = fullText.length;
          } else {
            // Find natural break point near the target position
            const targetPos = currentPos + approximateCharsPerPage;
            
            // Look for paragraph break (double newline) within +/- 20% of target
            const searchStart = Math.max(currentPos, targetPos - approximateCharsPerPage * 0.2);
            const searchEnd = Math.min(fullText.length, targetPos + approximateCharsPerPage * 0.2);
            const searchText = fullText.substring(searchStart, searchEnd);
            const paragraphBreak = searchText.indexOf('\n\n');
            
            if (paragraphBreak !== -1) {
              endPos = searchStart + paragraphBreak + 2; // Include the newlines
            } else {
              // Look for sentence break (. followed by space and capital letter)
              const sentenceBreak = searchText.search(/\.\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄ]/);
              
              if (sentenceBreak !== -1) {
                endPos = searchStart + sentenceBreak + 1; // After the period
              } else {
                // Fall back to approximate position, but avoid breaking words
                endPos = targetPos;
                while (endPos < fullText.length && fullText[endPos] !== ' ' && fullText[endPos] !== '\n') {
                  endPos++;
                }
              }
            }
          }
          
          const pageText = fullText.substring(currentPos, endPos).trim();
          pages.push({
            pageNumber: i + 1,
            items: [],
            styles: {},
            text: pageText,
            cleanText: this.cleanExtractedText(pageText)
          });
          
          currentPos = endPos;
        }
      }
      
      // Estimate text items count (approximate)
      const estimatedTextItems = fullText.split(/\s+/).filter(w => w.length > 0).length;
      
      const result: JSONPDFResult = {
        success: true,
        pages,
        fullText,
        cleanedText,
        metadata: {
          pageCount: pdfData.numpages,
          fonts: [], // pdf-parse doesn't provide font information
          hasVietnameseChars: vietnameseChars > 0,
          textItemsCount: estimatedTextItems,
          totalCharacters: fullText.length,
          cleanedCharacters: cleanedText.length
        },
        extraction_method: 'pdf-parse',
        confidence: this.calculateConfidence(cleanedText, estimatedTextItems, vietnameseChars)
      };
      
      console.log(`✅ pdf-parse extraction successful:`, {
        pages: result.metadata.pageCount,
        textItems: result.metadata.textItemsCount,
        characters: result.metadata.cleanedCharacters,
        confidence: Math.round(result.confidence * 100) + '%',
        vietnameseChars
      });
      
      return result;
      
    } catch (error) {
      console.error('❌ pdf-parse extraction failed:', error);
      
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
        extraction_method: 'pdf-parse-failed',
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
      
      // Analyze text content
      if (jsonResult.metadata.textItemsCount === 0) {
        analysis.push('❌ No text items found - likely image-based PDF');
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
        analysis.push('📋 Recommendation: pdf-parse extraction is sufficient');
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
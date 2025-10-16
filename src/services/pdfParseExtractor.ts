/**
 * 🚀 PDF Parse Extractor Service
 * 
 * Uses pdf-parse library (same as n8n workflow) for reliable text extraction
 * Note: pdf-parse requires Node.js Buffer API, so this service checks availability
 * 
 * In browser environment, will gracefully fallback to other extractors
 */

export interface PDFParseResult {
  text: string;
  numpages: number;
  numrender: number;
  info: any;
  metadata: any;
  version: string;
}

/**
 * Check if pdf-parse is available (Node.js environment)
 */
function isPdfParseAvailable(): boolean {
  // Check if Buffer is available (Node.js)
  return typeof Buffer !== 'undefined' && Buffer.from !== undefined;
}

export class PDFParseExtractor {
  /**
   * Extract text from PDF file using pdf-parse library
   * Same approach as n8n workflow for consistency
   */
  static async extractText(file: File): Promise<{
    text: string;
    success: boolean;
    error?: string;
    metadata?: {
      pages: number;
      title?: string;
      author?: string;
      creator?: string;
    };
  }> {
    try {
      console.log('📄 Checking if pdf-parse is available...');

      // Check if we're in Node.js environment
      if (!isPdfParseAvailable()) {
        return {
          text: '',
          success: false,
          error: 'pdf-parse requires Node.js Buffer API (not available in browser)',
        };
      }

      console.log('📄 Extracting PDF with pdf-parse library...');

      // Dynamic import pdf-parse (handle both ESM and CommonJS)
      const pdfParseModule = await import('pdf-parse');
      const pdfParse = (pdfParseModule as any).default || pdfParseModule;

      // Convert File to Buffer (same as n8n)
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      console.log('📊 PDF Buffer size:', buffer.length, 'bytes');

      // Extract using pdf-parse
      const data = await pdfParse(buffer, {
        // Options for better extraction
        max: 0, // Extract all pages (0 = no limit)
      });

      console.log('✅ PDF extraction successful:', {
        pages: data.numpages,
        textLength: data.text?.length || 0,
        version: data.version,
      });

      // Clean text (same logic as n8n)
      const cleanedText = data.text
        .replace(/\r\n/g, '\n')      // Normalize line endings
        .replace(/\n{3,}/g, '\n\n')  // Remove excessive newlines
        .replace(/\s{3,}/g, ' ')     // Replace multiple spaces
        .trim();

      console.log('🧹 Cleaned text length:', cleanedText.length);

      // Validate extracted text
      if (!cleanedText || cleanedText.length < 30) {
        throw new Error(`Extracted text too short: ${cleanedText.length} chars (minimum 30)`);
      }

      return {
        text: cleanedText,
        success: true,
        metadata: {
          pages: data.numpages,
          title: data.info?.Title,
          author: data.info?.Author,
          creator: data.info?.Creator,
        },
      };

    } catch (error) {
      console.error('❌ PDF extraction failed:', error);
      
      return {
        text: '',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Extract with validation and quality check
   */
  static async extractAndValidate(file: File): Promise<{
    isValid: boolean;
    sanitizedText: string | null;
    errors: string[];
    warnings: string[];
    metadata?: any;
  }> {
    const result = await this.extractText(file);

    if (!result.success) {
      return {
        isValid: false,
        sanitizedText: null,
        errors: [result.error || 'Extraction failed'],
        warnings: [],
      };
    }

    // Quality checks
    const warnings: string[] = [];
    
    if (result.text.length < 100) {
      warnings.push('Text content is very short - may be low quality');
    }

    if (result.metadata && result.metadata.pages > 20) {
      warnings.push('PDF has many pages - extraction may take longer');
    }

    return {
      isValid: true,
      sanitizedText: result.text,
      errors: [],
      warnings,
      metadata: result.metadata,
    };
  }
}

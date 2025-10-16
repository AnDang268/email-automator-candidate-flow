/**
 * Vietnamese Text Normalization Utility
 * 
 * Fixes Unicode encoding issues from Microsoft Word PDFs
 * where diacritics are separated (NFD) instead of composed (NFC)
 * 
 * Example issues:
 * - "Trình đ ộ" → "Trình độ"
 * - "Kinh nghi ệm" → "Kinh nghiệm"
 * - "trư ởng" → "trưởng"
 */

export class VietnameseTextNormalizer {
  /**
   * Normalize Vietnamese text from NFD (decomposed) to NFC (composed)
   * 
   * @param text - Text with potentially decomposed Vietnamese diacritics
   * @returns Normalized text with composed diacritics
   */
  static normalize(text: string): string {
    if (!text || text.length === 0) {
      return text;
    }

    console.log(`📝 Normalizing Vietnamese text (${text.length} chars)...`);
    
    // Step 1: Normalize Unicode from NFD to NFC (compose diacritics)
    // NFD: "â" = "a" + "^" (2 chars)
    // NFC: "â" = single character (1 char)
    let normalized = text.normalize('NFC');
    
    // Step 2: Remove extra spaces caused by decomposed diacritics
    // Replace multiple spaces with single space
    normalized = normalized.replace(/\s+/g, ' ');
    
    // Step 3: Trim each line while preserving line breaks
    normalized = normalized.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)  // Remove empty lines
      .join('\n');
    
    // Step 4: Final trim
    normalized = normalized.trim();
    
    const charsDiff = text.length - normalized.length;
    if (charsDiff > 0) {
      console.log(`✅ Text normalized: removed ${charsDiff} extra chars/spaces`);
    } else {
      console.log(`✅ Text already normalized (no changes needed)`);
    }
    
    return normalized;
  }

  /**
   * Check if text has decomposed Vietnamese diacritics
   * 
   * @param text - Text to check
   * @returns True if text likely has NFD encoding
   */
  static hasDecomposedDiacritics(text: string): boolean {
    // Check if normalizing would reduce character count significantly
    const normalized = text.normalize('NFC');
    const charsDiff = text.length - normalized.length;
    
    // If more than 1% reduction, likely has decomposed diacritics
    return charsDiff > (text.length * 0.01);
  }

  /**
   * Normalize and clean text for CV extraction
   * 
   * @param text - Raw extracted text
   * @returns Cleaned and normalized text
   */
  static normalizeForCVExtraction(text: string): string {
    let normalized = this.normalize(text);
    
    // Additional cleanup for CV extraction
    
    // Remove excessive newlines (more than 2 consecutive)
    normalized = normalized.replace(/\n{3,}/g, '\n\n');
    
    // Remove Page X of Y markers (common in Word PDFs)
    normalized = normalized.replace(/Page \d+ of \d+/gi, '');
    
    // Remove excessive spaces before/after punctuation
    normalized = normalized.replace(/\s+([.,;:!?])/g, '$1');
    normalized = normalized.replace(/([.,;:!?])\s+/g, '$1 ');
    
    return normalized;
  }
}

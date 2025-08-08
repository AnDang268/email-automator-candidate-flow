/**
 * FIXED CV Information Extractor
 * 
 * Corrected issues with:
 * - Over-aggressive PDF metadata detection
 * - Too strict text corruption handling
 * - Name validation that rejects valid names
 */

export interface VietnameseCVData {
  full_name: string;
  email: string;
  phone: string;
  address?: string;
  linkedin_url?: string;
  gender?: string;
  skills?: string;
  experience?: string;
  education?: string;
  extractedText: string;
}

export class FixedVietnameseCVExtractor {
  /**
   * Extract candidate information from Vietnamese CV text - FIXED VERSION
   */
  static extractCandidateInfo(text: string, fileName?: string): VietnameseCVData | null {
    console.log(`🇻🇳 Starting FIXED Vietnamese CV extraction for: ${fileName || 'unknown'}`);
    console.log(`📄 Input text length: ${text.length} characters`);
    console.log(`📝 Text preview: "${text.substring(0, 300)}..."`);

    // FIXED: More lenient edge case detection
    if (!text || text.length < 10) {
      console.warn(`❌ Text too short for meaningful extraction: ${text.length} chars`);
      return this.extractFromFilenameFallback(fileName || '');
    }
    
    // FIXED: Less aggressive corruption detection
    const readableRatio = (text.match(/[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g) || []).length / text.length;
    if (readableRatio < 0.05) { // Changed from 0.1 to 0.05
      console.warn(`❌ Text severely corrupted (${Math.round(readableRatio * 100)}% readable) - using filename fallback`);
      return this.extractFromFilenameFallback(fileName || '');
    }

    // Clean and normalize the text with FIXED logic
    const cleanedText = this.fixedCleanAndNormalizeText(text);
    console.log(`🧹 Cleaned text length: ${cleanedText.length} characters`);

    // Extract information in order of reliability
    const name = this.fixedExtractVietnameseName(cleanedText, fileName);
    const email = this.extractEmail(cleanedText);
    
    // FIXED: Less strict minimum viable extraction check
    if (!name && !email) {
      console.warn(`❌ Critical extraction failure: No valid name or email found`);
      console.warn(`📊 Text quality: ${cleanedText.length} chars, ${cleanedText.split(/\s+/).length} words`);
      
      // Try filename fallback
      const fallbackResult = this.extractFromFilenameFallback(fileName || '');
      if (fallbackResult) {
        console.log(`🆘 Using filename fallback extraction`);
        return {
          ...fallbackResult,
          extractedText: cleanedText
        };
      }
      
      return null;
    }
    
    const phone = this.extractPhone(cleanedText);
    const address = this.extractAddress(cleanedText);
    const linkedin = this.extractLinkedIn(cleanedText);
    const skills = this.extractSkills(cleanedText);
    const experience = this.extractExperience(cleanedText);
    const education = this.extractEducation(cleanedText);
    
    const finalEmail = email || "";
    
    // FIXED: Less aggressive final validation
    let finalName = name || "Unknown Candidate";
    
    if (finalName && finalName !== "Unknown Candidate") {
      if (this.fixedIsPDFMetadata(finalName)) {
        console.warn(`🚨 CRITICAL: Final validation caught PDF metadata as name: "${finalName}"`);
        
        const filenameName = this.extractNameFromFilename(fileName || '');
        if (filenameName && !this.fixedIsPDFMetadata(filenameName)) {
          finalName = filenameName;
          console.log(`✅ Using filename extracted name: "${finalName}"`);
        } else {
          console.warn(`❌ No valid filename extraction available - using fallback`);
          finalName = "Candidate " + Date.now().toString().slice(-6); // Generate fallback name
        }
      }
    }
    
    const result: VietnameseCVData = {
      full_name: finalName,
      email: finalEmail,
      phone: phone,
      address: address,
      linkedin_url: linkedin,
      gender: undefined,
      skills: skills,
      experience: experience,
      education: education,
      extractedText: cleanedText
    };

    console.log(`✅ FIXED Vietnamese CV extraction completed:`, {
      name: result.full_name,
      email: result.email,
      phone: result.phone || 'Not found',
      hasAddress: !!result.address,
      hasLinkedIn: !!result.linkedin_url,
      hasSkills: !!result.skills,
      hasExperience: !!result.experience,
      hasEducation: !!result.education
    });

    return result;
  }

  /**
   * FIXED: Clean and normalize text with more lenient approach
   */
  private static fixedCleanAndNormalizeText(text: string): string {
    if (!text) return "";

    let cleanedText = text;

    // STEP 1: Remove obvious PDF metadata only
    cleanedText = cleanedText
      .replace(/^[a-z]{2}_/, '') // Remove language prefixes like "en_"
      .replace(/Skia\/PDF[^a-zA-Z]*/g, '') // Remove Skia/PDF metadata
      .replace(/GoogleDocsRenderer[^a-zA-Z]*/g, '') // Remove Google Docs metadata
      .replace(/mailto:/g, '') // Clean mailto: prefixes
      
    // STEP 2: FIXED - Less aggressive corruption handling
    const totalLength = cleanedText.length;
    const corruptedChars = cleanedText.match(/[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g);
    const corruptionRatio = corruptedChars ? corruptedChars.length / totalLength : 0;

    console.log(`🔍 FIXED text corruption analysis: ${Math.round(corruptionRatio * 100)}% corrupted characters`);

    if (corruptionRatio > 0.95) { // Changed from 0.8 to 0.95
      console.log(`🚨 Extremely corrupted PDF detected - applying gentle cleaning`);
      
      // More lenient segment extraction
      const readableSegments = cleanedText.match(/[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9@._\-\d\s]{6,}/g) || [];
      
      if (readableSegments.length > 0) {
        cleanedText = readableSegments
          .filter(segment => {
            // Very lenient segment filtering
            const segmentCorruption = (segment.match(/[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g) || []).length / segment.length;
            return segmentCorruption < 0.8; // Changed from 0.5 to 0.8
          })
          .join(' ');
        
        console.log(`🔧 Salvaged ${readableSegments.length} readable segments`);
      } else {
        console.log(`💀 No readable segments found in extremely corrupted PDF`);
        return "";
      }
    } else {
      // FIXED: More lenient standard cleaning
      cleanedText = cleanedText
        .replace(/[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9\n\r]+/g, ' ') // Keep more content
        .replace(/[^\w\s@._\-àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮÝỲỶỸỴĐ]/g, ' ');
      
      console.log(`🧽 Applied gentle cleaning for ${Math.round(corruptionRatio * 100)}% corruption ratio`);
    }
    
    // STEP 3: Final normalization
    cleanedText = cleanedText
      .replace(/\s+/g, ' ')
      .trim();

    console.log(`🧹 FIXED text cleaning: ${text.length} → ${cleanedText.length} chars`);
    console.log(`📝 Cleaned preview: "${cleanedText.substring(0, 200)}..."`);

    return cleanedText;
  }

  /**
   * FIXED: Extract Vietnamese name with more lenient validation
   */
  private static fixedExtractVietnameseName(text: string, fileName?: string): string {
    console.log(`👤 FIXED extracting name (Vietnamese/English support)...`);

    // Try text-based extraction methods first
    const textMethods = [
      { name: "Header", method: () => this.extractNameFromHeader(text) },
      { name: "Vietnamese Patterns", method: () => this.extractNameFromPatterns(text) },
      { name: "English Patterns", method: () => this.extractNameFromEnglishPatterns(text) },
      { name: "Position", method: () => this.extractNameFromPosition(text) },
      { name: "Context", method: () => this.extractNameFromContext(text) }
    ];

    for (const [index, { name: methodName, method }] of textMethods.entries()) {
      try {
        const extractedName = method();
        console.log(`🔍 Method "${methodName}" extracted: "${extractedName || 'none'}"`);
        
        if (extractedName) {
          // FIXED: Less aggressive PDF metadata check
          if (this.fixedIsPDFMetadata(extractedName)) {
            console.warn(`🚨 Method "${methodName}" extracted PDF metadata: "${extractedName}" - REJECTING`);
            continue;
          }
          
          if (this.fixedIsValidVietnameseName(extractedName)) {
            console.log(`✅ Method "${methodName}" found valid name: "${extractedName}"`);
            return this.formatVietnameseName(extractedName);
          } else {
            console.log(`⚠️ Method "${methodName}" found name but validation failed: "${extractedName}"`);
          }
        }
      } catch (error) {
        console.warn(`⚠️ Name extraction method "${methodName}" failed:`, error.message);
      }
    }

    // Try filename extraction
    const fileNameExtracted = this.extractNameFromFilename(fileName || '');
    console.log(`📂 Filename extraction result: "${fileNameExtracted || 'none'}"`);
    
    if (fileNameExtracted) {
      if (this.fixedIsValidVietnameseName(fileNameExtracted)) {
        console.log(`⚠️ Using filename as fallback: "${fileNameExtracted}"`);
        return this.formatVietnameseName(fileNameExtracted);
      }
    }

    console.warn(`❌ Could not extract valid Vietnamese name from any source`);
    return null;
  }

  /**
   * FIXED: More lenient PDF metadata detection
   */
  private static fixedIsPDFMetadata(text: string): boolean {
    if (!text || text.length < 3) return false;
    
    const lowerText = text.toLowerCase();
    
    // FIXED: Only check for very obvious PDF metadata combinations
    const strictPdfMetadataKeywords = [
      'basefont arialmt encoding',
      'google docs renderer',
      'type font subtype',
      'fontdescriptor truetype',
      'creator producer moddate'
    ];
    
    // Only flag if it contains very specific PDF-only combinations
    for (const keyword of strictPdfMetadataKeywords) {
      if (lowerText.includes(keyword)) {
        console.log(`🚨 Detected strict PDF metadata: "${keyword}" in "${text}"`);
        return true;
      }
    }
    
    // Check for obvious PDF object patterns
    const strictMetadataPatterns = [
      /^Type\s+Font\s+BaseFont/i,
      /^\d+\s+\d+\s+obj/i,
      /BaseFont\s+ArialMT\s+Encoding\s+WinAnsiEncoding/i
    ];
    
    const isMetadata = strictMetadataPatterns.some(pattern => pattern.test(text));
    if (isMetadata) {
      console.log(`🚨 Detected strict PDF pattern in "${text}"`);
    }
    
    return isMetadata;
  }

  /**
   * FIXED: More lenient Vietnamese name validation
   */
  private static fixedIsValidVietnameseName(name: string): boolean {
    if (!name || name.length < 3 || name.length > 80) { // More lenient length
      return false;
    }

    const trimmed = name.trim();
    
    // Check if it's obvious PDF metadata
    if (this.fixedIsPDFMetadata(trimmed)) {
      console.log(`❌ Vietnamese name rejected as PDF metadata: "${trimmed}"`);
      return false;
    }

    const words = trimmed.split(/\s+/);

    // FIXED: Allow single names and up to 8 words
    if (words.length < 1 || words.length > 8) {
      console.log(`❌ Name rejected: ${words.length} words (expected 1-8)`);
      return false;
    }

    // Each word should be reasonable length - very lenient
    for (const word of words) {
      if (word.length < 1 || word.length > 25) {
        console.log(`❌ Name rejected: word "${word}" length ${word.length} (expected 1-25)`);
        return false;
      }
    }

    // FIXED: Allow periods and hyphens in names
    if (/[\d@#$%^&*()_+=\[\]{};:"\\|<>?/]/.test(trimmed)) {
      console.log(`❌ Name rejected: contains invalid characters`);
      return false;
    }

    // Extended list of Vietnamese family names
    const commonVietnameseFamilyNames = [
      'Nguyễn', 'Nguyen', 'Trần', 'Tran', 'Lê', 'Le', 'Phạm', 'Pham', 'Hoàng', 'Hoang',
      'Huỳnh', 'Huynh', 'Phan', 'Vũ', 'Vu', 'Võ', 'Vo', 'Đặng', 'Dang', 'Bùi', 'Bui',
      'Đỗ', 'Do', 'Hồ', 'Ho', 'Ngô', 'Ngo', 'Dương', 'Duong', 'Lý', 'Ly', 'Mai', 'Cao',
      'Lam', 'Minh', 'Quyen', 'Thu', 'Anh', 'Duc', 'Hung', 'Lan', 'Linh', 'Long', 'Nam',
      'Vinh', 'Phu', 'Thi', 'Van', 'Thanh', 'Kim', 'Son', 'Dinh', 'Bach', 'Tri'
    ];
    
    const firstWord = words[0];
    const hasVietnameseFamilyName = commonVietnameseFamilyNames.some(familyName => 
      firstWord.toLowerCase() === familyName.toLowerCase()
    );
    
    // If it has a Vietnamese family name, accept it
    if (hasVietnameseFamilyName) {
      console.log(`✅ Accepted Vietnamese family name: "${firstWord}"`);
      return true;
    }

    // FIXED: Very lenient pattern matching
    const hasValidCharacters = /^[A-Za-zÀ-ỹĐđ\s.,-]+$/.test(trimmed);
    
    if (!hasValidCharacters) {
      console.log(`❌ Name rejected: invalid character pattern`);
      return false;
    }

    // Check for obvious non-name words
    const nonNameWords = ['email', 'phone', 'address', 'resume', 'curriculum', 'vitae', 'basefont', 'encoding'];
    const lowerName = trimmed.toLowerCase();
    const hasNonNameWords = nonNameWords.some(word => lowerName.includes(word));
    
    if (hasNonNameWords) {
      console.log(`❌ Name rejected: contains non-name words`);
      return false;
    }
    
    console.log(`✅ FIXED name validation passed: "${trimmed}"`);
    return true;
  }

  // Keep other methods from original class (placeholder for now)
  private static extractNameFromHeader(text: string): string {
    // Implementation would be copied from original
    return "";
  }

  private static extractNameFromPatterns(text: string): string {
    // Implementation would be copied from original
    return "";
  }

  private static extractNameFromEnglishPatterns(text: string): string {
    // Implementation would be copied from original
    return "";
  }

  private static extractNameFromPosition(text: string): string {
    // Implementation would be copied from original
    return "";
  }

  private static extractNameFromContext(text: string): string {
    // Implementation would be copied from original
    return "";
  }

  private static extractNameFromFilename(fileName: string): string {
    if (!fileName) return "";
    
    // Enhanced handling for Vietnamese names WITHOUT diacritics
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,4}\.pdf$/i)) {
      const nameWithoutExtension = fileName.replace(/\.pdf$/i, '');
      const nameParts = nameWithoutExtension.split('_');
      
      if (nameParts.length >= 2 && nameParts.length <= 5) {
        const extractedName = nameParts
          .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join(' ');
        
        if (extractedName.length >= 6 && extractedName.split(' ').length >= 2) {
          return extractedName;
        }
      }
    }
    
    return "";
  }

  private static extractFromFilenameFallback(fileName: string): VietnameseCVData | null {
    if (!fileName) return null;
    
    const extractedName = this.extractNameFromFilename(fileName);
    
    if (extractedName && extractedName.length >= 6) {
      return {
        full_name: extractedName,
        email: "",
        phone: "",
        address: undefined,
        linkedin_url: undefined,
        gender: undefined,
        skills: undefined,
        experience: undefined,
        education: undefined,
        extractedText: `Filename-based extraction from: ${fileName}`
      };
    }
    
    return null;
  }

  private static formatVietnameseName(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  private static extractEmail(text: string): string {
    const emailPattern = /[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const match = text.match(emailPattern);
    return match ? match[0] : "";
  }

  private static extractPhone(text: string): string {
    const phonePattern = /(?:\+84|84)?[\s\-.()]?0?[1-9]\d{8,9}(?!\d)/g;
    const match = text.match(phonePattern);
    return match ? match[0] : "";
  }

  private static extractAddress(text: string): string {
    return "";
  }

  private static extractLinkedIn(text: string): string {
    const linkedinPattern = /(?:linkedin\.com\/in\/|linkedin\.com\/profile\/)[^\s]+/gi;
    const match = text.match(linkedinPattern);
    return match ? match[0] : "";
  }

  private static extractSkills(text: string): string {
    return "";
  }

  private static extractExperience(text: string): string {
    return "";
  }

  private static extractEducation(text: string): string {
    return "";
  }
}
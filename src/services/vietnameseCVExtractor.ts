/**
 * CV Information Extractor
 * 
 * Specialized service for extracting candidate information from Vietnamese and English CVs
 * Handles common name patterns, contact formats, and CV structures for both languages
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

export class VietnameseCVExtractor {
  /**
   * Extract candidate information from Vietnamese CV text
   */
  static extractCandidateInfo(text: string, fileName?: string): VietnameseCVData | null {
    console.log(`🇻🇳 Starting Vietnamese CV extraction for: ${fileName || 'unknown'}`);
    console.log(`📄 Input text length: ${text.length} characters`);
    console.log(`📝 Text preview: "${text.substring(0, 300)}..."`);

    // Clean and normalize the text first
    const cleanedText = this.cleanAndNormalizeText(text);
    console.log(`🧹 Cleaned text length: ${cleanedText.length} characters`);

    // Extract information in order of reliability
    const name = this.extractVietnameseName(cleanedText, fileName);
    const email = this.extractEmail(cleanedText);
    
    // Check if we have minimum viable extraction results
    if (!name && !email) {
      console.warn(`❌ Critical extraction failure: No valid name or email found`);
      console.warn(`📊 Text quality: ${cleanedText.length} chars, ${cleanedText.split(/\s+/).length} words`);
      
      // Return null or throw error to indicate extraction failure
      return null; // This will be handled by the caller
    }
    
    const phone = this.extractPhone(cleanedText);
    const address = this.extractAddress(cleanedText);
    const linkedin = this.extractLinkedIn(cleanedText);
    const skills = this.extractSkills(cleanedText);
    const experience = this.extractExperience(cleanedText);
    const education = this.extractEducation(cleanedText);
    
    const finalEmail = email || ""; // Don't generate fake emails anymore
    const finalName = name || "Unknown Candidate";
    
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

    console.log(`✅ Vietnamese CV extraction completed:`, {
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
   * Clean and normalize Vietnamese text
   */
  private static cleanAndNormalizeText(text: string): string {
    if (!text) return "";

    return text
      // Normalize Unicode (important for Vietnamese)
      .normalize('NFC')
      // Remove excessive whitespace
      .replace(/\s+/g, ' ')
      // Remove control characters
      // eslint-disable-next-line no-control-regex
      .replace(new RegExp('[\\u0000-\\u001f\\u007f]', 'g'), ' ')
      // Fix common OCR errors in Vietnamese
      .replace(/l\s+([aeiouàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])/gi, 'l$1')
      .replace(/rn/g, 'm') // Common OCR error
      .replace(/(\w)\s+(\w)/g, '$1$2') // Fix broken words
      .trim();
  }
  /**
   * Extract Vietnamese and English names with enhanced patterns
   */
  private static extractVietnameseName(text: string, fileName?: string): string {
    console.log(`👤 Extracting name (Vietnamese/English support)...`);
    console.log(`📝 First 200 chars of text: "${text.substring(0, 200)}"`);

    // Try text-based extraction methods first (more reliable)
    const textMethods = [
      () => this.extractNameFromHeader(text),
      () => this.extractNameFromPatterns(text),
      () => this.extractNameFromEnglishPatterns(text), // New method for English CVs
      () => this.extractNameFromPosition(text),
      () => this.extractNameFromContext(text)
    ];

    for (const [index, method] of textMethods.entries()) {
      try {
        const name = method();
        if (name && this.isValidVietnameseName(name)) {
          console.log(`✅ Text method ${index + 1} found valid name: "${name}"`);
          return this.formatVietnameseName(name);
        } else if (name) {
          console.log(`⚠️ Text method ${index + 1} found name but invalid: "${name}"`);
        }
      } catch (error) {
        console.warn(`⚠️ Name extraction method ${index + 1} failed:`, error.message);
      }
    }

    // Try relaxed text extraction before falling back to filename
    const relaxedName = this.extractNameRelaxed(text);
    if (relaxedName && relaxedName.length > 4) {
      console.log(`✅ Relaxed extraction found: "${relaxedName}"`);
      return this.formatVietnameseName(relaxedName);
    }

    // ENHANCED: For image-based PDFs, be more lenient with filename extraction
    const hasMinimumContent = text.length > 100 && text.split(/\s+/).length > 10;
    const isImageBasedPDF = text.length < 50 || text.split(/\s+/).length < 5;
    
    // Try filename extraction
    const fileNameExtracted = this.extractNameFromFilename(fileName || '');
    
    if (hasMinimumContent && fileNameExtracted) {
      // Standard validation for text-based PDFs
      if (this.isValidVietnameseName(fileNameExtracted)) {
        console.log(`⚠️ Using filename as fallback: "${fileNameExtracted}"`);
        return this.formatVietnameseName(fileNameExtracted);
      }
    } else if (isImageBasedPDF && fileNameExtracted) {
      // BYPASS VALIDATION: For image-based PDFs, trust filename extraction more
      console.log(`🖼️ Image-based PDF detected - bypassing strict validation for filename: "${fileNameExtracted}"`);
      // More lenient validation for image-based PDFs
      if (fileNameExtracted.length >= 6 && fileNameExtracted.split(' ').length >= 2) {
        return this.formatVietnameseName(fileNameExtracted);
      }
    } else if (!fileNameExtracted) {
      console.warn(`❌ Insufficient text content (${text.length} chars) and no filename extraction possible`);
    }

    console.warn(`❌ Could not extract valid Vietnamese name from any source`);
    return null; // Return null instead of "Unknown Candidate" to indicate failure
  }

  /**
   * Extract name from document header (first lines)
   */
  private static extractNameFromHeader(text: string): string {
    console.log(`🔍 Looking for name in document header...`);
    
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    // Check first 5 lines for name patterns
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const line = lines[i];
      console.log(`📝 Checking line ${i + 1}: "${line}"`);
      
      // Skip lines that are obviously not names
      if (this.isNotName(line)) {
        console.log(`❌ Line ${i + 1} is not a name`);
        continue;
      }
      
      // Look for name patterns (both Vietnamese and English)
      const nameMatch = line.match(/^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)$/);
      
      if (nameMatch) {
        const potentialName = nameMatch[1].trim();
        console.log(`🎯 Found potential name in line ${i + 1}: "${potentialName}"`);
        
        if (this.isValidVietnameseName(potentialName)) {
          return potentialName;
        }
      }
    }
    
    return "";
  }

  /**
   * Extract name using Vietnamese CV patterns
   */
  private static extractNameFromPatterns(text: string): string {
    console.log(`🔍 Looking for name using Vietnamese CV patterns...`);
    
    // Common Vietnamese CV patterns
    const patterns = [
      // "Họ và tên: NAME" pattern
      /(?:Họ\s+và\s+tên|Họ\s+tên|Tên)[:\s]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,
      
      // "CURRICULUM VITAE" followed by name  
      /CURRICULUM\s+VITAE\s+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,
      
      // Name before email or phone (Vietnamese context)
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)(?:\s+[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\s+(?:\+84|0)[1-9]\d{8,9})/gi
    ];

    for (const [index, pattern] of patterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          // Extract the name part from the match
          const nameMatch = match.match(/([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/);
          
          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(`🎯 Pattern ${index + 1} found potential name: "${potentialName}"`);
            
            if (this.isValidVietnameseName(potentialName)) {
              return potentialName;
            }
          }
        }
      }
    }
    
    return "";
  }

  /**
   * Extract name using English CV patterns
   */
  private static extractNameFromEnglishPatterns(text: string): string {
    console.log(`🔍 Looking for name using English CV patterns...`);
    
    // English CV patterns
    const patterns = [
      // "Name: NAME" or "Full Name: NAME" pattern
      /(?:Name|Full\s+Name)[:\s]+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/gi,
      
      // Name at document start (often first line in English CVs)
      /^([A-Z][A-Z\s]+)$/gm,
      
      // Name before contact info in English format
      /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})[\s\n]*(?:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(?:\+?1)?[0-9\s\-.()]{10,14})/gi,
      
      // Name in header context with English titles
      /(?:Curriculum\s+Vitae|Resume|CV)[\s\n]+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/gi,
      
      // Name with date format (common in English CVs)
      /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})[\s\n]*\d{2}[-/]\d{2}[-/]\d{4}/gi
    ];

    for (const [index, pattern] of patterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          // Extract the name part from the match
          const nameMatch = match.match(/([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/);
          
          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(`🎯 English pattern ${index + 1} found potential name: "${potentialName}"`);
            
            if (this.isValidEnglishName(potentialName)) {
              return potentialName;
            }
          }
        }
      }
    }
    
    return "";
  }

  /**
   * Extract name from document position (usually at the top)
   */
  private static extractNameFromPosition(text: string): string {
    console.log(`🔍 Looking for name by position...`);
    
    // Get first 500 characters and look for Vietnamese name patterns
    const firstPart = text.substring(0, 500);
    const namePattern = /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/g;
    
    const matches = firstPart.match(namePattern) || [];
    
    for (const match of matches) {
      const potentialName = match.trim();
      console.log(`🎯 Position-based extraction found: "${potentialName}"`);
      
      if (this.isValidVietnameseName(potentialName)) {
        return potentialName;
      }
    }
    
    return "";
  }
  /**
   * Extract name from filename with enhanced Vietnamese name support (with/without diacritics)
   */
  private static extractNameFromFilename(fileName: string): string {
    if (!fileName) return "";
    
    console.log(`📂 Extracting name from filename: "${fileName}"`);
    
    // Enhanced handling for Vietnamese names WITHOUT diacritics (like TRAN_LAM_MINH_QUYEN)
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,4}\.pdf$/i)) {
      const nameWithoutExtension = fileName.replace(/\.pdf$/i, '');
      const nameParts = nameWithoutExtension.split('_');
      
      if (nameParts.length >= 2 && nameParts.length <= 5) {
        // Convert to proper case and join with spaces
        const extractedName = nameParts
          .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join(' ');
        
        console.log(`📋 Vietnamese name without diacritics detected: "${extractedName}"`);
        
        // For names without diacritics, be more lenient with validation
        if (extractedName.length >= 6 && extractedName.split(' ').length >= 2) {
          return extractedName;
        }
      }
    }
    
    // Special handling for Google Docs generated filenames
    if (fileName.includes('_Backend_Developer') || fileName.includes('_Developer') || fileName.includes('_Engineer')) {
      const nameMatch = fileName.match(/^([A-Z][a-z]+_[A-Z][a-z]+_[A-Z][a-z]+)_/);
      if (nameMatch) {
        const extractedName = nameMatch[1].replace(/_/g, ' ');
        console.log(`📋 Google Docs filename pattern detected: "${extractedName}"`);
        return extractedName;
      }
    }
    
    // Remove extension and common prefixes
    const cleanName = fileName
      .replace(/\.(pdf|doc|docx|txt)$/i, '')
      .replace(/^(cv|resume|curriculum|vitae)[\s_-]*/i, '')
      .replace(/[\s_-]+/g, ' ')
      .trim();
    
    // Look for Vietnamese name pattern in filename (with diacritics)
    const nameMatch = cleanName.match(/([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/);
    
    if (nameMatch) {
      const potentialName = nameMatch[1].trim();
      console.log(`📂 Filename extraction found: "${potentialName}"`);
      
      if (this.isValidVietnameseName(potentialName)) {
        return potentialName;
      }
    }
    
    return "";
  }

  /**
   * Extract name from context clues (near contact info, titles, etc.)
   */
  private static extractNameFromContext(text: string): string {
    console.log(`🔍 Looking for name using context clues...`);
    
    // Look for names near contact information
    const contextPatterns = [
      // Name before phone/email pattern
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)[\s\n]*(?:(?:Phone|Tel|Mobile|SĐT|Điện thoại)[:\s]*(?:\+84|0)[1-9]\d{8,9}|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi,
      
      // Name after job title pattern
      /(?:Developer|Engineer|Programmer|Designer|Manager|Analyst|Assistant|Specialist|Kỹ sư|Lập trình viên|Thiết kế|Quản lý)[\s\n]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,
      
      // Name in contact section
      /(?:Contact|Liên hệ|Thông tin)[\s\S]*?([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi
    ];

    for (const [index, pattern] of contextPatterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const nameMatch = match.match(/([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/);
          
          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(`🎯 Context pattern ${index + 1} found potential name: "${potentialName}"`);
            
            if (this.isValidVietnameseName(potentialName)) {
              return potentialName;
            }
          }
        }
      }
    }
    
    return "";
  }

  /**
   * Relaxed name extraction for difficult cases
   */
  private static extractNameRelaxed(text: string): string {
    console.log(`🔍 Using relaxed name extraction...`);
    
    // Get first 1000 characters where names are most likely
    const firstPart = text.substring(0, 1000);
    
    // Find all potential Vietnamese name patterns
    const namePattern = /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/g;
    
    const allMatches = firstPart.match(namePattern) || [];
    
    // Score each potential name
    let bestName = "";
    let bestScore = 0;
    
    for (const match of allMatches) {
      const potentialName = match.trim();
      let score = 0;
      
      // Prefer names that appear early in document
      const position = firstPart.indexOf(potentialName);
      score += Math.max(0, 500 - position) / 100; // Early appearance bonus
      
      // Prefer names with proper Vietnamese structure
      const words = potentialName.split(/\s+/);
      if (words.length === 2 || words.length === 3) score += 2; // Common Vietnamese name length
      if (words.length === 4) score += 1;
      
      // Prefer names that don't contain common non-name words
      const lowerName = potentialName.toLowerCase();
      if (!this.isNotName(lowerName)) score += 2;
      
      // Prefer names near contact info
      const context = firstPart.substring(Math.max(0, position - 100), position + potentialName.length + 100);
      if (/@|\+84|0[1-9]\d{8}|phone|email|tel/i.test(context)) score += 1;
      
      console.log(`📊 Scoring "${potentialName}": ${score} points`);
      
      if (score > bestScore && this.isValidVietnameseNameRelaxed(potentialName)) {
        bestScore = score;
        bestName = potentialName;
      }
    }
    
    if (bestName) {
      console.log(`🏆 Best relaxed match: "${bestName}" with score ${bestScore}`);
    }
    
    return bestName;
  }
  /**
   * Extract email address - SIMPLE VERSION
   */
  private static extractEmail(text: string): string {
    console.log(`📧 SIMPLE EMAIL EXTRACTION starting...`);
    console.log(`📝 Looking in text: "${text.substring(0, 200)}..."`);
    
    // ULTRA-SIMPLE: Tìm pattern email cơ bản nhất, sau đó clean up
    const allEmails = text.match(/[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
    
    if (!allEmails) {
      console.log(`❌ No email patterns found`);
      return "";
    }
    
    console.log(`🔍 Found ${allEmails.length} email candidates: ${JSON.stringify(allEmails)}`);
    
    for (const candidate of allEmails) {
      console.log(`🧹 Processing candidate: "${candidate}"`);
      
      // Simple cleanup: cắt bỏ mọi thứ sau domain
      let cleanEmail = candidate;
      
      // Nếu có "http" hoặc ký tự lạ sau domain, cắt bỏ
      cleanEmail = cleanEmail.replace(/(\.com|\.net|\.org|\.vn|\.edu)[^a-zA-Z]*.*$/, '$1');
      
      console.log(`✂️ After cleanup: "${cleanEmail}"`);
      
      if (this.isValidEmail(cleanEmail)) {
        console.log(`✅ VALID EMAIL FOUND: ${cleanEmail}`);
        return cleanEmail;
      } else {
        console.log(`❌ Invalid after cleanup: ${cleanEmail}`);
      }
    }

    console.log(`❌ No valid email after processing all candidates`);
    return "";
  }
  /**
   * Extract phone number
   */
  private static extractPhone(text: string): string {
    console.log(`📱 Extracting phone number...`);
    
    const phonePatterns = [
      // Vietnamese mobile prefixes (improved patterns)
      /(?:\+84|84)?[\s\-.()]?0?(3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])\d{7,8}\b/g,
      // Standard Vietnamese phone
      /(?:\+84|84)?[\s\-.()]?0[1-9]\d{8,9}\b/g,
      // Labeled phone (Vietnamese)
      /(?:Phone|Tel|Mobile|SĐT|Điện thoại|Di động|phone|tel|mobile)[:\s]*(\+?[0-9][\d\s\-()]{7,14})/gi,
      // Phone near contact section
      /(?:Contact|Liên hệ|Thông tin liên hệ)[\s\S]{0,200}?(\+?84[\s\-.]?[0-9][\d\s\-()]{8,12}|0[1-9][\d\s\-()]{8,10})/gi
    ];

    const foundPhones = new Set<string>();

    for (const pattern of phonePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match
            .replace(/^(Phone|Tel|Mobile|SĐT|Điện thoại|Di động|phone|tel|mobile|Contact|Liên hệ|Thông tin liên hệ)[:\s]*/i, '')
            .replace(/[^\d+]/g, '');
          
          if (this.isValidVietnamesePhone(cleanPhone)) {
            console.log(`✅ Found valid phone: ${cleanPhone}`);
            foundPhones.add(cleanPhone);
          } else {
            console.log(`❌ Invalid phone found: ${cleanPhone}`);
          }
        }
      }
    }

    // Return the first valid phone found
    const phoneArray = Array.from(foundPhones);
    if (phoneArray.length > 0) {
      console.log(`✅ Selected phone: ${phoneArray[0]}`);
      return phoneArray[0];
    }

    console.log(`❌ No valid phone found`);
    return "";
  }
  /**
   * Extract address
   */
  private static extractAddress(text: string): string {
    console.log(`🏠 Extracting address...`);
    
    const addressPatterns = [
      // Vietnamese address patterns
      /(?:Địa chỉ|Address|Nơi ở|Chỗ ở)[:\s]*([^\n]+)/gi,
      // City/Province patterns
      /(?:TP\.?|Thành phố|City|Tỉnh|Province)\s*([^\n,]+)/gi,
      // District patterns
      /(?:Quận|Huyện|Q\.|H\.)\s*([^\n,]+)/gi,
      // Street patterns
      /(?:Đường|Phố|Street|St\.)\s*([^\n,]+)/gi,
      // Address near contact section
      /(?:Contact|Liên hệ|Thông tin)[\s\S]{0,300}?(?:Địa chỉ|Address)[:\s]*([^\n]+)/gi
    ];

    const foundAddresses = [];

    for (const pattern of addressPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanAddress = match
            .replace(/^(Địa chỉ|Address|Nơi ở|Chỗ ở|TP\.?|Thành phố|City|Tỉnh|Province|Quận|Huyện|Q\.|H\.|Đường|Phố|Street|St\.|Contact|Liên hệ|Thông tin)[:\s]*/i, '')
            .trim();
          
          if (cleanAddress && cleanAddress.length > 10 && cleanAddress.length < 200) {
            console.log(`✅ Found address: ${cleanAddress}`);
            foundAddresses.push(cleanAddress);
          }
        }
      }
    }

    // Return the longest/most complete address found
    if (foundAddresses.length > 0) {
      const bestAddress = foundAddresses.reduce((longest, current) => 
        current.length > longest.length ? current : longest
      );
      console.log(`✅ Selected address: ${bestAddress}`);
      return bestAddress;
    }

    console.log(`❌ No valid address found`);
    return "";
  }

  /**
   * Extract LinkedIn URL
   */
  private static extractLinkedIn(text: string): string {
    const linkedinPattern = /(?:linkedin\.com\/in\/|linkedin\.com\/profile\/)[^\s]+/gi;
    const match = text.match(linkedinPattern);
    return match ? match[0] : "";
  }
  /**
   * Extract skills section
   */
  private static extractSkills(text: string): string {
    console.log(`🛠️ Extracting skills...`);
    
    const skillsPatterns = [
      // Vietnamese skills section
      /(?:Kỹ năng|Skills|Abilities|Năng lực|Chuyên môn)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Technical skills
      /(?:Technical\s+Skills|Programming|Lập trình|Công nghệ)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Professional skills
      /(?:Professional\s+Skills|Chuyên nghiệp|Nghề nghiệp)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Software skills
      /(?:Software|Phần mềm|Tools|Công cụ)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi
    ];

    const foundSkills = [];

    for (const pattern of skillsPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanSkills = match
            .replace(/^(Kỹ năng|Skills|Abilities|Năng lực|Chuyên môn|Technical\s+Skills|Programming|Lập trình|Công nghệ|Professional\s+Skills|Chuyên nghiệp|Nghề nghiệp|Software|Phần mềm|Tools|Công cụ)[:\s]*/i, '')
            .trim()
            .substring(0, 1000); // Limit length
          
          if (cleanSkills && cleanSkills.length > 5) {
            console.log(`✅ Found skills section: ${cleanSkills.substring(0, 100)}...`);
            foundSkills.push(cleanSkills);
          }
        }
      }
    }

    // Combine or return the most comprehensive skills section
    if (foundSkills.length > 0) {
      const bestSkills = foundSkills.reduce((longest, current) => 
        current.length > longest.length ? current : longest
      );
      console.log(`✅ Selected skills: ${bestSkills.substring(0, 100)}...`);
      return bestSkills;
    }

    console.log(`❌ No skills section found`);
    return "";
  }

  /**
   * Extract experience section
   */
  private static extractExperience(text: string): string {
    const expPatterns = [
      /(?:Kinh nghiệm|Experience|Work\s+Experience)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi,
      /(?:Employment|Career)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi
    ];

    for (const pattern of expPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1]?.trim().substring(0, 1000) || "";
      }
    }

    return "";
  }

  /**
   * Extract education section
   */
  private static extractEducation(text: string): string {
    const eduPatterns = [
      /(?:Học vấn|Education|Academic)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi,
      /(?:University|College|School)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi
    ];

    for (const pattern of eduPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1]?.trim().substring(0, 500) || "";
      }
    }

    return "";
  }

  /**
   * Check if line is not a name
   */
  private static isNotName(line: string): boolean {
    const lowerLine = line.toLowerCase();
    
    const nonNameIndicators = [
      'curriculum', 'vitae', 'resume', 'cv', 'email', 'phone', 'tel', 'mobile',
      'address', 'linkedin', 'skype', 'facebook', 'website', 'www',
      'objective', 'summary', 'experience', 'education', 'skills', 'projects',
      'languages', 'certifications', 'awards', 'references', 'hobbies',
      '@', 'http', 'www.', '.com', '.net', '.org', '+84', '0'
    ];

    return nonNameIndicators.some(indicator => lowerLine.includes(indicator));
  }
  /**
   * Validate Vietnamese name
   */
  private static isValidVietnameseName(name: string): boolean {
    if (!name || name.length < 6 || name.length > 50) {
      return false;
    }

    const trimmed = name.trim();
    const words = trimmed.split(/\s+/);

    // Must have at least 2 words, max 6
    if (words.length < 2 || words.length > 6) {
      return false;
    }

    // Each word should be reasonable length
    for (const word of words) {
      if (word.length < 2 || word.length > 15) {
        return false;
      }
    }

    // Should not contain numbers or special characters
    if (/[\d@#$%^&*()_+=[\]{};':"\\|,.<>?/]/.test(trimmed)) {
      return false;
    }

    // Should match Vietnamese or English name pattern
    // Pattern supports both Vietnamese diacritical characters and English ASCII
    const namePattern = /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+$/;
    
    return namePattern.test(trimmed);
  }

  /**
   * Validate English name
   */
  private static isValidEnglishName(name: string): boolean {
    if (!name || name.length < 4 || name.length > 50) {
      return false;
    }

    const trimmed = name.trim();
    const words = trimmed.split(/\s+/);

    // Must have at least 2 words (first + last name), max 5
    if (words.length < 2 || words.length > 5) {
      return false;
    }

    // Each word should be reasonable length  
    for (const word of words) {
      if (word.length < 2 || word.length > 15) {
        return false;
      }
    }

    // Should not contain numbers or special characters
    if (/[\d@#$%^&*()_+=[\]{};':"\\|,.<>?/]/.test(trimmed)) {
      return false;
    }

    // Check for common non-name English words
    const lowerName = trimmed.toLowerCase();
    const nonNameWords = [
      'experience', 'education', 'skills', 'objective', 'summary', 
      'employment', 'qualification', 'developer', 'engineer', 'manager',
      'university', 'college', 'degree', 'certificate', 'project'
    ];
    
    if (nonNameWords.some(word => lowerName.includes(word))) {
      return false;
    }

    // Should match English name pattern (only ASCII letters)
    const englishNamePattern = /^[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)+$/;
    
    return englishNamePattern.test(trimmed);
  }

  /**
   * Relaxed validation for difficult extraction cases
   */
  private static isValidVietnameseNameRelaxed(name: string): boolean {
    if (!name || name.length < 4 || name.length > 60) {
      return false;
    }

    const trimmed = name.trim();
    const words = trimmed.split(/\s+/);

    // Allow wider range of word count
    if (words.length < 2 || words.length > 8) {
      return false;
    }

    // Each word should be reasonable length (more relaxed)
    for (const word of words) {
      if (word.length < 1 || word.length > 20) {
        return false;
      }
    }

    // Should not contain excessive numbers or special characters (more relaxed)
    const specialCharCount = (trimmed.match(/[\d@#$%^&*()_+=[\]{};':"\\|,.<>?/]/g) || []).length;
    if (specialCharCount > trimmed.length * 0.3) {
      return false;
    }

    // Must contain at least some Vietnamese or Latin characters
    const hasValidChars = /[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈỸÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮÝỲỶỸỴĐa-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(trimmed);
    
    return hasValidChars;
  }

  /**
   * Format Vietnamese name properly
   */
  private static formatVietnameseName(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  /**
   * Validate email format and filter out PDF metadata
   */
  private static isValidEmail(email: string): boolean {
    if (!email || email.length < 5 || email.length > 50) {
      return false;
    }

    // Check for PDF metadata keywords that indicate this is not a real email
    const pdfMetadataKeywords = [
      'GoogleDocsRenderer',
      'PDFRenderer',
      'DocRenderer',
      'Microsoft',
      'Adobe',
      'Creator',
      'Producer',
      'Title',
      'Subject',
      'Keywords',
      'Author',
      'ModDate',
      'CreationDate',
      'PDF',
      'Generator'
    ];

    // Check if email contains any PDF metadata keywords
    const lowerEmail = email.toLowerCase();
    for (const keyword of pdfMetadataKeywords) {
      if (lowerEmail.includes(keyword.toLowerCase())) {
        console.log(`❌ Email rejected due to PDF metadata keyword: ${keyword}`);
        return false;
      }
    }

    const emailRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})$/;
    return emailRegex.test(email);
  }

  /**
   * Validate phone number (Vietnamese and international formats)
   */
  private static isValidVietnamesePhone(phone: string): boolean {
    if (!phone || phone.length < 9 || phone.length > 15) {
      return false;
    }

    const cleanPhone = phone.replace(/[^\d+]/g, '');
    
    // Vietnamese patterns
    const vietnamesePatterns = [
      /^0[1-9]\d{8,9}$/,           // Vietnamese local: 0xxxxxxxxx
      /^\+84[1-9]\d{8,9}$/,        // Vietnamese international: +84xxxxxxxxx
      /^84[1-9]\d{8,9}$/           // Vietnamese without +: 84xxxxxxxxx
    ];

    // International patterns
    const internationalPatterns = [
      /^\+1[0-9]{10}$/,            // US/Canada: +1xxxxxxxxxx
      /^1[0-9]{10}$/,              // US/Canada without +: 1xxxxxxxxxx
      /^\+[1-9]\d{7,14}$/,         // General international: +countrycode + 7-14 digits
      /^[1-9]\d{7,12}$/            // General format: 8-13 digits
    ];

    // Test Vietnamese patterns first
    for (const pattern of vietnamesePatterns) {
      if (pattern.test(cleanPhone)) {
        return true;
      }
    }

    // Test international patterns
    for (const pattern of internationalPatterns) {
      if (pattern.test(cleanPhone)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Generate fallback email if none found
   */
  private static generateFallbackEmail(name: string, fileName?: string): string {
    const baseName = name !== "Unknown Candidate" 
      ? name.toLowerCase().replace(/\s+/g, '.').replace(/[^\w.]/g, '')
      : fileName ? fileName.replace(/\.(pdf|doc|docx|txt)$/i, '').toLowerCase().replace(/[^\w]/g, '') 
      : 'candidate';
    
    return `${baseName}.${Date.now()}@candidate.local`;
  }
}

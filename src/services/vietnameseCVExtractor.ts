/**
 * Vietnamese CV Information Extractor
 * 
 * Specialized service for extracting candidate information from Vietnamese CVs
 * Handles common Vietnamese name patterns, contact formats, and CV structures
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
  static extractCandidateInfo(text: string, fileName?: string): VietnameseCVData {
    console.log(`🇻🇳 Starting Vietnamese CV extraction for: ${fileName || 'unknown'}`);
    console.log(`📄 Input text length: ${text.length} characters`);
    console.log(`📝 Text preview: "${text.substring(0, 300)}..."`);

    // Clean and normalize the text first
    const cleanedText = this.cleanAndNormalizeText(text);
    console.log(`🧹 Cleaned text length: ${cleanedText.length} characters`);

    // Extract information in order of reliability
    const name = this.extractVietnameseName(cleanedText, fileName);
    const email = this.extractEmail(cleanedText);
    const phone = this.extractPhone(cleanedText);
    const address = this.extractAddress(cleanedText);
    const linkedin = this.extractLinkedIn(cleanedText);
    const skills = this.extractSkills(cleanedText);
    const experience = this.extractExperience(cleanedText);
    const education = this.extractEducation(cleanedText);

    // Generate fallback contact info if needed
    const finalEmail = email || this.generateFallbackEmail(name, fileName);
    
    const result: VietnameseCVData = {
      full_name: name,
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
      .replace(/[\x00-\x1F\x7F]/g, ' ')
      // Fix common OCR errors in Vietnamese
      .replace(/l\s+([aeiouàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])/gi, 'l$1')
      .replace(/rn/g, 'm') // Common OCR error
      .replace(/(\w)\s+(\w)/g, '$1$2') // Fix broken words
      .trim();
  }

  /**
   * Extract Vietnamese name with enhanced patterns
   */
  private static extractVietnameseName(text: string, fileName?: string): string {
    console.log(`👤 Extracting Vietnamese name...`);

    // Try multiple extraction methods
    const methods = [
      () => this.extractNameFromHeader(text),
      () => this.extractNameFromPatterns(text),
      () => this.extractNameFromPosition(text),
      () => this.extractNameFromFilename(fileName || '')
    ];

    for (const [index, method] of methods.entries()) {
      try {
        const name = method();
        if (name && this.isValidVietnameseName(name)) {
          console.log(`✅ Method ${index + 1} found valid name: "${name}"`);
          return this.formatVietnameseName(name);
        }
      } catch (error) {
        console.warn(`⚠️ Name extraction method ${index + 1} failed:`, error.message);
      }
    }

    console.warn(`⚠️ Could not extract valid Vietnamese name, using fallback`);
    return "Unknown Candidate";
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
      
      // Look for name patterns
      const nameMatch = line.match(/^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)$/);
      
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
   * Extract name using common CV patterns
   */
  private static extractNameFromPatterns(text: string): string {
    console.log(`🔍 Looking for name using CV patterns...`);
    
    // Common Vietnamese CV patterns
    const patterns = [
      // "Họ và tên: NAME" pattern
      /(?:Họ\s+và\s+tên|Họ\s+tên|Tên|Name|Full\s+Name)[:\s]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,
      
      // "CURRICULUM VITAE" followed by name
      /CURRICULUM\s+VITAE\s+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,
      
      // Name before email or phone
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
   * Extract name from filename
   */
  private static extractNameFromFilename(fileName: string): string {
    if (!fileName) return "";
    
    console.log(`📂 Extracting name from filename: "${fileName}"`);
    
    // Remove extension and common prefixes
    let cleanName = fileName
      .replace(/\.(pdf|doc|docx|txt)$/i, '')
      .replace(/^(cv|resume|curriculum|vitae)[\s_-]*/i, '')
      .replace(/[\s_-]+/g, ' ')
      .trim();
    
    // Look for Vietnamese name pattern in filename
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
   * Extract email address
   */
  private static extractEmail(text: string): string {
    console.log(`📧 Extracting email address...`);
    
    const emailPatterns = [
      // Standard email pattern
      /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/g,
      // Labeled email
      /(?:Email|E-mail|Gmail|Mail|email)[:\s]*([a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,}))/gi
    ];

    for (const pattern of emailPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanEmail = match.replace(/^(Email|E-mail|Gmail|Mail|email)[:\s]*/i, '').trim();
          if (this.isValidEmail(cleanEmail)) {
            console.log(`✅ Found valid email: ${cleanEmail}`);
            return cleanEmail;
          }
        }
      }
    }

    console.log(`❌ No valid email found`);
    return "";
  }

  /**
   * Extract phone number
   */
  private static extractPhone(text: string): string {
    console.log(`📱 Extracting phone number...`);
    
    const phonePatterns = [
      // Vietnamese phone patterns
      /(?:\+84|84)?[\s\-.?]?0[1-9]\d{8,9}\b/g,
      /0[1-9]\d{8,9}\b/g,
      // Labeled phone
      /(?:Phone|Tel|Mobile|SĐT|Điện thoại|phone)[:\s]*(\+?[0-9][\d\s\-()]{7,14})/gi
    ];

    for (const pattern of phonePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match
            .replace(/^(Phone|Tel|Mobile|SĐT|Điện thoại|phone)[:\s]*/i, '')
            .replace(/[^\d+]/g, '');
          
          if (this.isValidVietnamesePhone(cleanPhone)) {
            console.log(`✅ Found valid phone: ${cleanPhone}`);
            return cleanPhone;
          }
        }
      }
    }

    console.log(`❌ No valid phone found`);
    return "";
  }

  /**
   * Extract address
   */
  private static extractAddress(text: string): string {
    const addressPatterns = [
      /(?:Địa chỉ|Address|Nơi ở)[:\s]*([^\n]+)/gi,
      /(?:TP\.?|Thành phố|City)\s*([^\n,]+)/gi
    ];

    for (const pattern of addressPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1]?.trim() || "";
      }
    }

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
    const skillsPatterns = [
      /(?:Kỹ năng|Skills|Abilities)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi,
      /(?:Technical\s+Skills|Programming)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi
    ];

    for (const pattern of skillsPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1]?.trim().substring(0, 500) || "";
      }
    }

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

    // Should match Vietnamese name pattern
    const vietnameseNamePattern = /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+$/;
    
    return vietnameseNamePattern.test(trimmed);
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
   * Validate email format
   */
  private static isValidEmail(email: string): boolean {
    if (!email || email.length < 5 || email.length > 50) {
      return false;
    }

    const emailRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})$/;
    return emailRegex.test(email);
  }

  /**
   * Validate Vietnamese phone number
   */
  private static isValidVietnamesePhone(phone: string): boolean {
    if (!phone || phone.length < 9 || phone.length > 15) {
      return false;
    }

    const cleanPhone = phone.replace(/[^\d+]/g, '');
    const vietnamesePatterns = [
      /^0[1-9]\d{8,9}$/,
      /^\+84[1-9]\d{8,9}$/,
      /^84[1-9]\d{8,9}$/
    ];

    return vietnamesePatterns.some(pattern => pattern.test(cleanPhone));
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

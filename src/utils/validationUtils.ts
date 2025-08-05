/**
 * Validation utilities for candidate data
 * Handles email, phone, and content validation with proper Unicode support
 */

export class ValidationUtils {
  /**
   * Validate email format with comprehensive checks
   */
  static isValidEmail(email: string): boolean {
    if (!email || typeof email !== 'string') {
      return false;
    }

    // Clean the email
    const cleanEmail = email.trim().toLowerCase();
    
    // Basic length check
    if (cleanEmail.length < 5 || cleanEmail.length > 100) {
      return false;
    }

    // Check for placeholder emails
    const placeholderPatterns = [
      '@candidate.local',
      '@example.com',
      '@test.com',
      '@placeholder.com',
      'noemail@',
      'unknown@',
      'temp@'
    ];
    
    if (placeholderPatterns.some(pattern => cleanEmail.includes(pattern))) {
      return false;
    }

    // Comprehensive email regex with Unicode support
    const emailRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9._+-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})$/;
    
    if (!emailRegex.test(cleanEmail)) {
      return false;
    }

    // Additional checks for common issues
    if (cleanEmail.includes('..') || cleanEmail.startsWith('.') || cleanEmail.endsWith('.')) {
      return false;
    }

    // Check for invalid characters after @
    const [, domain] = cleanEmail.split('@');
    if (domain && (domain.includes('_') || domain.startsWith('-') || domain.endsWith('-'))) {
      return false;
    }

    return true;
  }

  /**
   * Validate Vietnamese phone number format
   */
  static isValidPhone(phone: string): boolean {
    if (!phone || typeof phone !== 'string') {
      return false;
    }

    // Clean the phone number
    const cleanPhone = phone.replace(/[\s\-\(\)\+\.]/g, '');
    
    // Basic length check
    if (cleanPhone.length < 9 || cleanPhone.length > 15) {
      return false;
    }

    // Check if it's all digits (with optional leading +)
    const phoneRegex = /^(\+84|84|0)?[0-9]{8,11}$/;
    if (!phoneRegex.test(cleanPhone)) {
      return false;
    }

    // Vietnamese phone number patterns
    const vnPatterns = [
      /^(\+84|84)?0?[1-9][0-9]{8}$/, // Mobile: 10 digits starting with 0x
      /^(\+84|84)?[1-9][0-9]{8}$/, // Mobile: 9 digits without leading 0
      /^(\+84|84)?0?2[0-9]{8}$/, // Landline: starts with 02
      /^(\+84|84)?0?[3-9][0-9]{8}$/ // Mobile: starts with 03-09
    ];

    return vnPatterns.some(pattern => pattern.test(cleanPhone));
  }

  /**
   * Validate candidate name
   */
  static isValidName(name: string): boolean {
    if (!name || typeof name !== 'string') {
      return false;
    }

    const cleanName = name.trim();
    
    // Basic length check
    if (cleanName.length < 2 || cleanName.length > 100) {
      return false;
    }

    // Check for placeholder names
    const placeholderNames = [
      'unknown candidate',
      'unknown name',
      'no name',
      'candidate',
      'test',
      'example',
      'placeholder',
      'temp',
      'untitled'
    ];
    
    if (placeholderNames.some(placeholder => 
      cleanName.toLowerCase().includes(placeholder))) {
      return false;
    }

    // Check for obvious PDF metadata
    const metadataPatterns = [
      /^\d+\s+0\s+obj/i,
      /\/type\s*\/\w+/i,
      /\/filter\s*\/\w+/i,
      /\/length\s*\d+/i,
      /\/font/i,
      /\/page/i,
      /endobj/i,
      /stream/i,
      /endstream/i
    ];

    if (metadataPatterns.some(pattern => pattern.test(cleanName))) {
      return false;
    }

    // Vietnamese name pattern (allows Vietnamese characters, spaces, dots, apostrophes)
    const nameRegex = /^[a-zA-ZÀ-ỹĐđ\s\.\'\-]+$/;
    if (!nameRegex.test(cleanName)) {
      return false;
    }

    // Must contain at least one letter
    if (!/[a-zA-ZÀ-ỹĐđ]/.test(cleanName)) {
      return false;
    }

    return true;
  }

  /**
   * Validate extracted content quality
   */
  static isValidContent(content: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!content || typeof content !== 'string') {
      errors.push('Nội dung không hợp lệ');
      return { isValid: false, errors };
    }

    const cleanContent = content.trim();

    // Minimum length check
    if (cleanContent.length < 50) {
      errors.push('Nội dung quá ngắn (tối thiểu 50 ký tự)');
    }

    // Maximum length check
    if (cleanContent.length > 500000) {
      errors.push('Nội dung quá dài (tối đa 500KB)');
    }

    // Check for excessive metadata
    const metadataRatio = this.calculateMetadataRatio(cleanContent);
    if (metadataRatio > 0.7) {
      errors.push('Nội dung chứa quá nhiều metadata PDF');
    }

    // Check for meaningful text
    const meaningfulTextRatio = this.calculateMeaningfulTextRatio(cleanContent);
    if (meaningfulTextRatio < 0.3) {
      errors.push('Nội dung không chứa đủ text có ý nghĩa');
    }

    // Test JSON serialization
    try {
      JSON.stringify(cleanContent);
    } catch (jsonError) {
      errors.push('Nội dung chứa ký tự không hợp lệ cho JSON');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Calculate ratio of PDF metadata in content
   */
  private static calculateMetadataRatio(content: string): number {
    const metadataPatterns = [
      /\d+\s+0\s+obj/g,
      /\/Type\s*\/\w+/g,
      /\/Filter\s*\/\w+/g,
      /\/Length\s*\d+/g,
      /\/Font/g,
      /\/Page/g,
      /endobj/g,
      /stream/g,
      /endstream/g,
      /\/ProcSet/g,
      /\/MediaBox/g,
      /\/Contents/g
    ];

    let metadataCharCount = 0;
    metadataPatterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        metadataCharCount += matches.join('').length;
      }
    });

    return metadataCharCount / content.length;
  }

  /**
   * Calculate ratio of meaningful text (letters, Vietnamese characters, common words)
   */
  private static calculateMeaningfulTextRatio(content: string): number {
    // Count meaningful characters (letters, Vietnamese characters, spaces, punctuation)
    const meaningfulChars = content.match(/[a-zA-ZÀ-ỹĐđ\s\.\,\;\:\!\?\-\(\)]/g);
    const meaningfulCharCount = meaningfulChars ? meaningfulChars.length : 0;

    return meaningfulCharCount / content.length;
  }

  /**
   * Validate candidate profile data before database insertion
   */
  static validateCandidateProfile(profileData: Record<string, unknown>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check required candidate_id
    if (!profileData.candidate_id) {
      errors.push('Thiếu candidate_id');
    }

    // Validate CV summary if present
    if (profileData.cv_summary && typeof profileData.cv_summary === 'string') {
      const contentValidation = this.isValidContent(profileData.cv_summary);
      if (!contentValidation.isValid) {
        errors.push(...contentValidation.errors.map(e => `CV Summary: ${e}`));
      }
    }

    // Validate text fields length
    const textFields = ['skills', 'career_objectives', 'preferred_industries', 'achievements'];
    textFields.forEach(field => {
      if (profileData[field] && typeof profileData[field] === 'string') {
        const value = profileData[field] as string;
        if (value.length > 5000) {
          errors.push(`${field} quá dài (tối đa 5000 ký tự)`);
        }
      }
    });

    // Validate numeric fields
    if (profileData.experience_years && typeof profileData.experience_years === 'number') {
      if (profileData.experience_years < 0 || profileData.experience_years > 50) {
        errors.push('Số năm kinh nghiệm không hợp lệ (0-50)');
      }
    }

    // Validate salary expectations
    if (profileData.salary_expectation_low && typeof profileData.salary_expectation_low === 'number') {
      if (profileData.salary_expectation_low < 0) {
        errors.push('Mức lương mong muốn không hợp lệ');
      }
    }

    if (profileData.salary_expectation_high && typeof profileData.salary_expectation_high === 'number') {
      if (profileData.salary_expectation_high < 0) {
        errors.push('Mức lương mong muốn không hợp lệ');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Generate fallback email for candidates without valid email
   */
  static generateFallbackEmail(fullName: string, fileName: string): string {
    // Clean the name for email
    const cleanName = fullName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '.')
      .substring(0, 20);
    
    // Clean the filename
    const cleanFileName = fileName
      .replace(/\.[^/.]+$/, '') // Remove extension
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 10);
    
    const timestamp = Date.now().toString().slice(-6);
    
    return `${cleanName}.${cleanFileName}.${timestamp}@candidate.local`;
  }
}
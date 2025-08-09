/**
 * Comprehensive test for Universal CV Extractor
 * Tests both English and Vietnamese CV parsing
 */

// Mock the UniversalCVExtractor for testing
class TestUniversalCVExtractor {
  static extractCandidateInfo(text, fileName) {
    console.log(`🌐 UNIVERSAL CV extraction for: ${fileName || 'unknown'}`);
    
    if (!text || text.length < 10) {
      return this.createFallbackFromFilename(fileName || '');
    }
    
    const cleanedText = this.intelligentTextCleaning(text);
    const language = this.detectLanguage(cleanedText);
    
    console.log(`🔍 Detected language: ${language}`);
    
    const name = this.extractNameUniversal(cleanedText, fileName, language);
    const email = this.extractEmailRobust(cleanedText);
    const phone = this.extractPhoneRobust(cleanedText);
    
    if (!name && !email && !phone) {
      return this.createFallbackFromFilename(fileName || '');
    }
    
    const result = {
      full_name: name || this.generateFallbackName(fileName),
      email: email || '',
      phone: phone || '',
      address: this.extractAddressRobust(cleanedText, language) || '',
      extractedText: cleanedText,
      language: language,
      confidence_score: this.calculateConfidenceScore({
        name: name || '', email: email || '', phone: phone || ''
      })
    };
    
    console.log(`✅ UNIVERSAL extraction completed:`, {
      name: result.full_name,
      email: result.email,
      phone: result.phone,
      language: result.language,
      confidence: Math.round(result.confidence_score * 100) + '%'
    });
    
    return result;
  }
  
  static intelligentTextCleaning(text) {
    let cleaned = text
      .replace(/Skia\/PDF[^a-zA-Z\u00C0-\u1EF9]*/g, '')
      .replace(/GoogleDocsRenderer[^a-zA-Z\u00C0-\u1EF9]*/g, '')
      .replace(/mailto:/g, '')
      .replace(/https?:\/\/[^\s]+/g, ' ');
    
    const readableSegments = cleaned.match(/[a-zA-Z\u00C0-\u1EF9@._\-\d\s:,().]{4,}/g) || [];
    
    if (readableSegments.length > 0) {
      const goodSegments = readableSegments.filter(segment => {
        const readableChars = segment.match(/[a-zA-Z\u00C0-\u1EF9@._\-\d\s:,()]/g);
        const readableRatio = readableChars ? readableChars.length / segment.length : 0;
        return readableRatio > 0.5;
      });
      cleaned = goodSegments.join(' ');
    }
    
    return cleaned.replace(/\s+/g, ' ').trim();
  }
  
  static detectLanguage(text) {
    const vietnameseWords = ['họ', 'tên', 'email', 'điện thoại', 'địa chỉ', 'kinh nghiệm'];
    const englishWords = ['name', 'email', 'phone', 'address', 'experience', 'education'];
    
    const hasVietnamese = vietnameseWords.some(word => text.toLowerCase().includes(word));
    const hasEnglish = englishWords.some(word => text.toLowerCase().includes(word));
    
    if (hasVietnamese && hasEnglish) return 'mixed';
    if (hasVietnamese) return 'vietnamese';
    return 'english';
  }
  
  static extractNameUniversal(text, fileName, language) {
    // Try pattern-based extraction
    const patterns = language === 'vietnamese' ? [
      /(?:Họ\s+và\s+tên|Họ\s+tên|Tên|Full\s+Name)[:\s\-]+([A-ZÀ-ỹĐđ][a-zA-ZÀ-ỹĐđ\s]{2,40})/gi,
    ] : [
      /(?:Full\s+Name|Name)[:\s]+([A-Z][a-zA-Z\s]{2,40})/gi,
    ];
    
    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const nameMatch = match.match(/([A-ZÀ-ỹĐđ][a-zA-ZÀ-ỹĐđ\s.,-]{2,40})/);
          if (nameMatch) {
            const name = nameMatch[1].trim();
            if (!this.containsPDFMetadata(name)) {
              console.log(`✅ Pattern extraction: "${name}"`);
              return this.formatName(name);
            }
          }
        }
      }
    }
    
    // Try filename extraction
    const filenameName = this.extractNameFromFilename(fileName);
    if (filenameName) {
      console.log(`✅ Filename extraction: "${filenameName}"`);
      return filenameName;
    }
    
    return '';
  }
  
  static extractEmailRobust(text) {
    const emailPattern = /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g;
    let match;
    
    while ((match = emailPattern.exec(text)) !== null) {
      const email = match[1].toLowerCase().trim();
      if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
        console.log(`✅ Found valid email: ${email}`);
        return email;
      }
    }
    
    return '';
  }
  
  static extractPhoneRobust(text) {
    const phonePattern = /\b(?:\+84|84)?[\s\-.]?0?(3[2-9]|5[25689]|7[06-9]|8[1-689]|9[0-46-9])\d{7,8}\b/g;
    const matches = text.match(phonePattern);
    
    if (matches) {
      for (const match of matches) {
        const cleanPhone = match.replace(/[^\d+]/g, '');
        
        if (!/^[12]\d{7}$/.test(cleanPhone) && cleanPhone.length >= 9 && cleanPhone.length <= 15) {
          console.log(`✅ Found valid phone: ${cleanPhone}`);
          return cleanPhone;
        }
      }
    }
    
    return '';
  }
  
  static extractAddressRobust(text, language) {
    const patterns = language === 'vietnamese' ? [
      /(?:Địa\s*chỉ|Address)[:\s]+([a-zA-ZÀ-ỹĐđ0-9\s,.-]{10,100})/gi,
    ] : [
      /(?:Address)[:\s]+([a-zA-Z0-9\s,.-]{10,100})/gi,
    ];
    
    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const address = match.replace(/^(Địa chỉ|Address)[:\s]*/i, '').trim();
          
          const readableChars = address.match(/[a-zA-ZÀ-ỹĐđ0-9\s,.-]/g);
          const readableRatio = readableChars ? readableChars.length / address.length : 0;
          
          if (readableRatio > 0.7 && address.length >= 10) {
            console.log(`✅ Found valid address: ${address.substring(0, 30)}...`);
            return address;
          }
        }
      }
    }
    
    return '';
  }
  
  static extractNameFromFilename(fileName) {
    if (!fileName) return '';
    
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,5}\.pdf$/i)) {
      const baseName = fileName.replace(/\.pdf$/i, '');
      const parts = baseName.split('_');
      
      const nameParts = parts.filter(part => 
        !['BACKEND', 'FRONTEND', 'FULL', 'STACK', 'DEVELOPER', 'ENGINEER', 'CV'].includes(part.toUpperCase())
      );
      
      if (nameParts.length >= 2 && nameParts.length <= 5) {
        const name = nameParts
          .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join(' ');
        return name;
      }
    }
    
    return '';
  }
  
  static containsPDFMetadata(text) {
    const metadataKeywords = [
      'google docs renderer', 'skia/pdf', 'basefont arialmt',
      'type font', 'encoding winansi'
    ];
    
    const lowerText = text.toLowerCase();
    return metadataKeywords.some(keyword => lowerText.includes(keyword));
  }
  
  static formatName(name) {
    return name.trim().split(/\s+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }
  
  static calculateConfidenceScore(data) {
    let score = 0;
    if (data.name && !data.name.startsWith('Candidate ')) score += 0.3;
    if (data.email) score += 0.25;
    if (data.phone) score += 0.2;
    return Math.min(score, 1.0);
  }
  
  static generateFallbackName(fileName) {
    if (fileName) {
      const baseName = fileName.replace(/\.(pdf|doc|docx)$/i, '').replace(/[_-]/g, ' ');
      if (baseName.length > 3) {
        return this.formatName(baseName);
      }
    }
    return `Candidate ${Date.now().toString().slice(-6)}`;
  }
  
  static createFallbackFromFilename(fileName) {
    const name = this.extractNameFromFilename(fileName);
    if (!name) return null;
    
    return {
      full_name: name,
      email: '',
      phone: '',
      extractedText: `Filename-based extraction from: ${fileName}`,
      language: 'mixed',
      confidence_score: 0.3
    };
  }
}

console.log('🧪 Starting Universal CV Extractor Tests\n');

// Test 1: Vietnamese CV
console.log('=== Test 1: Vietnamese CV ===');
const vietnameseText = `
Hồ Sơ Ứng Viên
Họ và tên: Nguyễn Văn An
Email: nguyen.van.an@gmail.com
Điện thoại: 0912345678
Địa chỉ: 123 Đường ABC, Quận 1, TP.HCM
Kinh nghiệm: 3 năm làm việc
`;
const result1 = TestUniversalCVExtractor.extractCandidateInfo(vietnameseText, 'NGUYEN_VAN_AN.pdf');
console.log('Result:', result1);
console.log('');

// Test 2: English CV
console.log('=== Test 2: English CV ===');
const englishText = `
RESUME
Full Name: John Smith
Email: john.smith@company.com
Phone: +1-555-123-4567
Address: 456 Oak Street, New York, NY
Experience: 5 years in software development
`;
const result2 = TestUniversalCVExtractor.extractCandidateInfo(englishText, 'John_Smith_Resume.pdf');
console.log('Result:', result2);
console.log('');

// Test 3: Corrupted PDF with filename fallback
console.log('=== Test 3: Corrupted PDF ===');
const corruptedText = 'GoogleDocsRenderer Skia/PDF some corrupt binary data ¶™K ÝØåª|a„Áaç';
const result3 = TestUniversalCVExtractor.extractCandidateInfo(corruptedText, 'CAO_PHU_VINH_Backend_Developer.pdf');
console.log('Result:', result3);
console.log('');

// Test 4: Mixed language CV
console.log('=== Test 4: Mixed Language CV ===');
const mixedText = `
CV - Curriculum Vitae
Full Name: Trần Thị Mai
Họ tên: Trần Thị Mai
Email: mai.tran@example.com
Phone: +84912345678
Experience: Working in international company
Kinh nghiệm: 4 năm làm việc
`;
const result4 = TestUniversalCVExtractor.extractCandidateInfo(mixedText, 'TRAN_THI_MAI.pdf');
console.log('Result:', result4);

console.log('\n✅ All Universal CV Extractor tests completed!');
/**
 * Test script to verify parsing fixes
 * Run with: node test-parsing-fixes.js
 */

// Mock the FixedVietnameseCVExtractor for testing
class TestFixedVietnameseCVExtractor {
  static extractCandidateInfo(text, fileName) {
    console.log(`🧪 Testing extraction with text: "${text.substring(0, 100)}..."`);
    console.log(`📁 Filename: ${fileName}`);
    
    const name = this.fixedExtractName(text, fileName);
    const email = this.extractEmail(text);
    
    if (!name && !email) {
      console.log(`❌ No name or email found - using filename fallback`);
      return this.extractFromFilenameFallback(fileName);
    }
    
    return {
      full_name: name || "Unknown Candidate",
      email: email || "",
      phone: this.extractPhone(text),
      extractedText: text
    };
  }
  
  static fixedExtractName(text, fileName) {
    // Test various name patterns
    const namePatterns = [
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/g
    ];
    
    for (const pattern of namePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          if (this.fixedIsValidVietnameseName(match.trim())) {
            console.log(`✅ Found valid name in text: "${match.trim()}"`);
            return match.trim();
          }
        }
      }
    }
    
    // Try filename
    const filenameName = this.extractNameFromFilename(fileName);
    if (filenameName && this.fixedIsValidVietnameseName(filenameName)) {
      console.log(`✅ Found valid name in filename: "${filenameName}"`);
      return filenameName;
    }
    
    return null;
  }
  
  static fixedIsValidVietnameseName(name) {
    if (!name || name.length < 3 || name.length > 80) {
      return false;
    }
    
    const words = name.trim().split(/\s+/);
    if (words.length < 1 || words.length > 8) {
      return false;
    }
    
    // Check for obvious PDF metadata
    const lowerName = name.toLowerCase();
    if (lowerName.includes('basefont') || lowerName.includes('encoding') || 
        lowerName.includes('google docs renderer') || lowerName.includes('type font')) {
      console.log(`❌ Rejected PDF metadata: "${name}"`);
      return false;
    }
    
    // Check for invalid characters
    if (/[\d@#$%^&*()_+=\[\]{};:"\\|<>?/]/.test(name)) {
      console.log(`❌ Rejected invalid characters: "${name}"`);
      return false;
    }
    
    // Check Vietnamese family names
    const commonNames = [
      'nguyen', 'tran', 'le', 'pham', 'hoang', 'huynh', 'phan', 'vu', 'vo', 'dang', 
      'bui', 'do', 'ho', 'ngo', 'duong', 'ly', 'mai', 'cao', 'lam', 'minh', 'quyen'
    ];
    
    const firstWord = words[0].toLowerCase();
    if (commonNames.includes(firstWord)) {
      console.log(`✅ Vietnamese family name detected: "${words[0]}"`);
      return true;
    }
    
    // General name validation
    const hasValidChars = /^[A-Za-zÀ-ỹĐđ\s.,-]+$/.test(name);
    if (!hasValidChars) {
      console.log(`❌ Rejected invalid pattern: "${name}"`);
      return false;
    }
    
    console.log(`✅ Name passed validation: "${name}"`);
    return true;
  }
  
  static extractNameFromFilename(fileName) {
    if (!fileName) return "";
    
    // Handle underscore-separated names
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,4}\.pdf$/i)) {
      const nameWithoutExtension = fileName.replace(/\.pdf$/i, '');
      const nameParts = nameWithoutExtension.split('_');
      
      if (nameParts.length >= 2 && nameParts.length <= 5) {
        const extractedName = nameParts
          .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join(' ');
        
        console.log(`📂 Extracted from filename: "${extractedName}"`);
        return extractedName;
      }
    }
    
    return "";
  }
  
  static extractFromFilenameFallback(fileName) {
    const name = this.extractNameFromFilename(fileName);
    if (name) {
      return {
        full_name: name,
        email: "",
        phone: "",
        extractedText: `Filename fallback: ${fileName}`
      };
    }
    return null;
  }
  
  static extractEmail(text) {
    const match = text.match(/[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    return match ? match[0] : "";
  }
  
  static extractPhone(text) {
    const match = text.match(/(?:\+84|84)?[\s\-.()]?0?[1-9]\d{8,9}(?!\d)/);
    return match ? match[0] : "";
  }
}

// Test cases
console.log("🧪 Starting parsing fix tests...\n");

// Test case 1: Corrupted PDF with some readable content
console.log("=== Test 1: Corrupted PDF ===");
const corruptedText = "Google Docs Renderer Nguyễn Văn An email: an.nguyen@gmail.com phone: 0912345678";
const result1 = TestFixedVietnameseCVExtractor.extractCandidateInfo(
  corruptedText, 
  "NGUYEN_VAN_AN.pdf"
);
console.log("Result:", result1);
console.log("");

// Test case 2: Filename-only extraction
console.log("=== Test 2: Filename extraction ===");
const emptyText = "BaseFont ArialMT Encoding WinAnsiEncoding corrupted binary data";
const result2 = TestFixedVietnameseCVExtractor.extractCandidateInfo(
  emptyText, 
  "TRAN_LAM_MINH_QUYEN.pdf"
);
console.log("Result:", result2);
console.log("");

// Test case 3: Normal extraction
console.log("=== Test 3: Normal extraction ===");
const normalText = "Họ và tên: Lê Thị Mai Email: mai.le@company.vn Điện thoại: +84912345678";
const result3 = TestFixedVietnameseCVExtractor.extractCandidateInfo(
  normalText, 
  "LE_THI_MAI_CV.pdf"
);
console.log("Result:", result3);
console.log("");

// Test case 4: PDF metadata rejection
console.log("=== Test 4: PDF metadata rejection ===");
const metadataText = "Type Font BaseFont ArialMT Encoding WinAnsiEncoding some readable text Cao Phú Vinh email test@test.com";
const result4 = TestFixedVietnameseCVExtractor.extractCandidateInfo(
  metadataText, 
  "CAO_PHU_VINH_Backend_Developer.pdf"
);
console.log("Result:", result4);

console.log("\n✅ All tests completed!");
/**
 * Test cases for filename extraction
 * Run this to verify the filename cleaning logic works correctly
 */

import { FilenameNameExtractor } from './filenameNameExtractor';

// Test cases covering various Vietnamese CV filename formats
const testFilenames = [
  // Current case
  "NGUYEN NGOC QUYNH ANH - A24H.pdf",
  
  // Common Vietnamese patterns
  "CV_TRAN_VAN_MINH.pdf",
  "Ho-So_Le-Thi-Huong_2024.docx", 
  "Resume - Pham Duc Long - Final.pdf",
  "NGUYEN THI MAI ANH - Software Engineer.pdf",
  "cv-vu-minh-duc-update-v2.pdf",
  "HoSo_HOANG_VAN_NAM_Latest.pdf",
  
  // With prefixes
  "CV-DANG-THI-LINH.pdf",
  "Resume_BUI_QUOC_KHANH.docx",
  "Curriculum_LE_MINH_QUAN.pdf",
  "HoSo_PHAN_THI_THUY.pdf",
  "Profile-TRAN-THANH-SON.pdf",
  
  // With suffixes  
  "NGUYEN VAN LONG - 2024.pdf",
  "LE THI HOAN - CV - New.pdf",
  "PHAM MINH DUC - Resume - Final - Copy.pdf",
  "TRAN THI LINH - B25A.pdf",
  "VU QUOC DAT - Software Developer - V3.pdf",
  
  // Complex cases
  "UngVien_NGUYEN_THANH_TUNG_SoftwareEngineer_2024_Final.pdf",
  "CV_Ho-So_LE-VAN-MINH_Update_V2_Latest.docx",
  "Resume-Profile-TRAN-THI-MAI-Developer-New.pdf",
  
  // Edge cases
  "nguyen van duc.pdf", // lowercase
  "NGUYEN-VAN-LONG.pdf", // all dashes
  "LE_THI_HUONG_123.pdf", // with numbers
  "CV Template - PHAM VAN NAM.pdf", // with template
  
  // Invalid cases (should return null)
  "Template-Resume-Modern.pdf",
  "CV-Format-2024.pdf", 
  "Resume-Sample.pdf",
  "Document123.pdf"
];

console.log("🧪 Testing Filename Name Extraction");
console.log("=" .repeat(50));

testFilenames.forEach((filename, index) => {
  console.log(`\n${index + 1}. Testing: "${filename}"`);
  
  const variations = FilenameNameExtractor.extractAllNameVariations(filename);
  
  if (variations.length === 0) {
    console.log("   ❌ No valid name extracted");
  } else {
    console.log(`   ✅ Best match: "${variations[0].name}" (confidence: ${variations[0].confidence})`);
    
    if (variations.length > 1) {
      console.log("   📋 Other variations:");
      variations.slice(1).forEach(v => {
        console.log(`      - "${v.name}" (confidence: ${v.confidence})`);
      });
    }
  }
});

console.log("\n" + "=".repeat(50));
console.log("✅ Filename extraction test completed!");
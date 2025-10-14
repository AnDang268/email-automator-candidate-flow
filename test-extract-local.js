/**
 * Local PDF Extraction Test
 * Tests if the PDF can be extracted properly with our code
 */

const fs = require('fs');
const path = require('path');

// Try to extract text using pdf-parse (similar to PDF.js)
async function testExtraction() {
  console.log('\n=== TESTING PDF EXTRACTION ===\n');
  
  const pdfPath = 'c:\\Users\\ancld\\Downloads\\7. CHAU_VAN_LEN_AC.pdf';
  
  if (!fs.existsSync(pdfPath)) {
    console.error('❌ PDF file not found at:', pdfPath);
    console.log('Please update the path in test-extract-local.js');
    return;
  }
  
  console.log('✅ PDF file found:', pdfPath);
  console.log('File size:', fs.statSync(pdfPath).size, 'bytes');
  
  // Check if pdf-parse is installed
  let pdfParse;
  try {
    pdfParse = require('pdf-parse');
  } catch (e) {
    console.log('\n⚠️  pdf-parse not installed. Installing...\n');
    const { execSync } = require('child_process');
    execSync('npm install pdf-parse --no-save', { stdio: 'inherit' });
    pdfParse = require('pdf-parse');
  }
  
  try {
    const dataBuffer = fs.readFileSync(pdfPath);
    console.log('\n📄 Parsing PDF...\n');
    
    const data = await pdfParse(dataBuffer);
    
    console.log('=== EXTRACTION RESULTS ===\n');
    console.log('Pages:', data.numpages);
    console.log('Text length:', data.text.length, 'characters');
    console.log('Info:', JSON.stringify(data.info, null, 2));
    
    console.log('\n=== TEXT PREVIEW (First 500 chars) ===\n');
    console.log(data.text.substring(0, 500));
    
    console.log('\n=== UNICODE ANALYSIS ===\n');
    
    // Check for NFD encoding (decomposed diacritics)
    const originalLength = data.text.length;
    const normalizedNFC = data.text.normalize('NFC');
    const normalizedLength = normalizedNFC.length;
    const diff = originalLength - normalizedLength;
    
    console.log('Original length (NFD?):', originalLength);
    console.log('Normalized length (NFC):', normalizedLength);
    console.log('Difference:', diff, 'characters');
    
    if (diff > 0) {
      console.log('✅ PDF has NFD encoding (decomposed diacritics)');
      console.log('   Normalization will fix this!');
    } else {
      console.log('✅ PDF already has NFC encoding (no fix needed)');
    }
    
    console.log('\n=== CANDIDATE INFO CHECK ===\n');
    
    // Check for name pattern
    const namePattern = /CHÂU VĂN LÊN/i;
    const hasName = namePattern.test(normalizedNFC);
    console.log('Name "CHÂU VĂN LÊN" found?', hasName ? '✅ YES' : '❌ NO');
    
    // Check for email
    const emailPattern = /lenac@gmail\.com/i;
    const hasEmail = emailPattern.test(normalizedNFC);
    console.log('Email "lenac@gmail.com" found?', hasEmail ? '✅ YES' : '❌ NO');
    
    // Check for phone (might not have)
    const phonePattern = /\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/;
    const hasPhone = phonePattern.test(normalizedNFC);
    console.log('Phone number found?', hasPhone ? '✅ YES' : '❌ NO');
    
    console.log('\n=== VALIDATION CHECK ===\n');
    
    const passesMinLength = normalizedLength >= 5;
    const passesMinWords = normalizedNFC.split(/\s+/).length >= 3;
    const hasReadableText = /[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(normalizedNFC);
    
    console.log('Min 5 chars:', passesMinLength ? '✅ PASS' : '❌ FAIL', `(${normalizedLength} chars)`);
    console.log('Min 3 words:', passesMinWords ? '✅ PASS' : '❌ FAIL', `(${normalizedNFC.split(/\s+/).length} words)`);
    console.log('Has readable text:', hasReadableText ? '✅ PASS' : '❌ FAIL');
    console.log('Has candidate info:', (hasName || hasEmail) ? '✅ PASS' : '❌ FAIL');
    
    const shouldPass = passesMinLength && passesMinWords && hasReadableText && (hasName || hasEmail);
    
    console.log('\n=== FINAL VERDICT ===\n');
    if (shouldPass) {
      console.log('✅✅✅ PDF SHOULD IMPORT SUCCESSFULLY! ✅✅✅');
      console.log('\nIf import still fails, it means:');
      console.log('1. Browser cache not cleared (old code running)');
      console.log('2. Dev server not restarted (old build)');
      console.log('3. Code not deployed to browser');
    } else {
      console.log('❌ PDF WILL FAIL IMPORT');
      console.log('\nReasons:');
      if (!passesMinLength) console.log('  - Text too short');
      if (!passesMinWords) console.log('  - Too few words');
      if (!hasReadableText) console.log('  - No readable text');
      if (!hasName && !hasEmail) console.log('  - Missing candidate info');
    }
    
    console.log('\n=== NORMALIZED TEXT PREVIEW ===\n');
    console.log(normalizedNFC.substring(0, 500));
    
  } catch (error) {
    console.error('\n❌ Extraction failed:', error.message);
    console.error('\nThis might mean:');
    console.error('- PDF is corrupted');
    console.error('- PDF is encrypted');
    console.error('- PDF is image-based (needs OCR)');
  }
}

testExtraction().catch(console.error);

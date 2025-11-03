// Test PDF extraction ONLY (no AI) for "BẠCH TU VAN - AC.pdf"
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import the extraction service
async function testExtraction() {
  console.log('🔍 Testing PDF extraction for BẠCH TU VAN - AC.pdf\n');

  const pdfPath = path.join(__dirname, '..', 'BACH TU VAN - AC.pdf');

  // Dynamically import the extraction service
  const { EnhancedPDFTextExtractor } = await import('../src/services/enhancedPDFTextExtractor.js');

  console.log('📄 Extracting text from PDF...\n');

  const result = await EnhancedPDFTextExtractor.extract(pdfPath);

  console.log('\n' + '='.repeat(80));
  console.log('📊 EXTRACTION RESULTS');
  console.log('='.repeat(80));
  console.log(`✅ Confidence: ${result.confidence}`);
  console.log(`✅ Text length: ${result.text.length} chars`);
  console.log(`✅ Method used: ${result.method}`);
  console.log('\n📝 First 800 characters:\n');
  console.log(result.text.substring(0, 800));
  console.log('\n' + '='.repeat(80));

  // Check for key Vietnamese information
  console.log('\n🔍 Checking for key information:\n');

  const checks = {
    'Name "BẠCH THỊ TÚ VÂN"': /BẠCH.*TÚ.*VÂN/i.test(result.text),
    'Email "bachtuvan.0109@gmail.com"': /bachtuvan\.0109@gmail\.com/i.test(result.text),
    'Phone "037.685.3930"': /037.*685.*3930/.test(result.text),
    'Position "CONTENT MARKETING"': /CONTENT.*MARKETING/i.test(result.text),
    'Company "DG MEDIA"': /DG.*MEDIA/i.test(result.text),
    'Birthday "06.01.1999"': /06\.01\.1999/.test(result.text),
  };

  Object.entries(checks).forEach(([label, found]) => {
    console.log(`  ${found ? '✅' : '❌'} ${label}`);
  });

  console.log('\n✅ Extraction test completed!');
  console.log('\n💡 Conclusion:');
  if (Object.values(checks).every(v => v)) {
    console.log('   ✅ PDF extraction is working PERFECTLY!');
    console.log('   ✅ The 429 error is only from Gemini API rate limit');
    console.log('   ✅ Wait 1-2 minutes and try again');
  } else {
    console.log('   ⚠️  Some information missing - need to investigate');
  }
}

testExtraction().catch(console.error);

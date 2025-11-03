// Test CV extraction for BẠCH TU VAN - AC.pdf
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import pdf from 'pdf-parse';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testExtraction() {
  const pdfPath = path.join(__dirname, '..', 'BẠCH TU VAN - AC.pdf');

  if (!fs.existsSync(pdfPath)) {
    console.error('❌ File not found:', pdfPath);
    console.log('\n📁 Current directory:', __dirname);
    console.log('📁 Looking for: BẠCH TU VAN - AC.pdf in project root');
    return;
  }

  console.log('📄 Reading PDF file...\n');

  const dataBuffer = fs.readFileSync(pdfPath);
  const data = await pdf(dataBuffer);

  console.log('📊 PDF Info:');
  console.log('  Pages:', data.numpages);
  console.log('  Text length:', data.text.length, 'chars');
  console.log('\n📝 Extracted text (first 1000 chars):\n');
  console.log('─'.repeat(80));
  console.log(data.text.substring(0, 1000));
  console.log('─'.repeat(80));

  // Check for key information
  console.log('\n🔍 Checking for key information:\n');

  const checks = {
    'Name "Bạch Thị Tú Vân"': /Bạch.*Tú.*Vân/i.test(data.text),
    'Email "bachtuvan.0109@gmail.com"': /bachtuvan\.0109@gmail\.com/i.test(data.text),
    'Phone "037.685.3930"': /037.*685.*3930/i.test(data.text),
    'Birthday "06.01.1999"': /06.*01.*1999/i.test(data.text),
    'Position "Content Marketing"': /Content.*Marketing/i.test(data.text),
    'Company "DG MEDIA"': /DG.*MEDIA/i.test(data.text),
  };

  Object.entries(checks).forEach(([label, found]) => {
    console.log(`  ${found ? '✅' : '❌'} ${label}`);
  });

  // Check for multi-column pattern
  console.log('\n🎨 Layout Analysis:\n');

  const skillIndex = data.text.search(/kỹ năng|skills/i);
  const workIndex = data.text.search(/kinh nghiệm|experience/i);
  const contactIndex = data.text.search(/email|phone|điện thoại/i);

  console.log('  Skill section position:', skillIndex);
  console.log('  Work section position:', workIndex);
  console.log('  Contact section position:', contactIndex);

  if (skillIndex > 0 && workIndex > 0) {
    if (skillIndex < workIndex) {
      console.log('\n  🎨 Pattern: Skills appear BEFORE Work');
      console.log('  📋 Layout: Likely 2-column (sidebar left + main right)');
    } else {
      console.log('\n  📄 Pattern: Normal order (Work before Skills)');
      console.log('  📋 Layout: Likely single column');
    }
  }

  console.log('\n✅ Test completed!');
  console.log('\n💡 Next steps:');
  console.log('   1. If text extraction looks good → AI prompt issue');
  console.log('   2. If text is garbled → Try OCR mode');
  console.log('   3. If layout is 2-column → Multi-column reordering should apply');
}

testExtraction().catch(console.error);

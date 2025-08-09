// Test IMPROVED patterns
const testText = 'en_Cao_Phu_Vinh_Backend_DeveloperSkia/PDFm133GoogleDocsRenderermailto:vinhcao.og@gmail.comhttp://github.com/skaarlcooper';

console.log('🧪 Testing IMPROVED extraction patterns');
console.log('Input text:', testText.substring(0, 100) + '...');

// IMPROVED email pattern - with word boundaries and better cleanup
const emailPattern = /(?:mailto:)?([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
let match;
const emails = [];

while ((match = emailPattern.exec(testText)) !== null) {
  const email = match[1]; // Get captured group without mailto:
  console.log('Raw match:', match[0]);
  console.log('Clean email:', email);
  emails.push(email);
}

console.log('📧 IMPROVED email extraction result:', emails);

// IMPROVED filename extraction - more precise pattern
const fileName = 'CAO_PHU_VINH_Backend_Developer.pdf';
console.log('\n📂 Testing IMPROVED filename extraction:');
console.log('Filename:', fileName);

// Pattern specifically for job titles at the end
const jobPattern = /^([A-Z]+(?:_[A-Z]+){1,3})_(?:Backend_Developer|Frontend_Developer|Full_Stack_Developer|Developer|Engineer)\.pdf$/i;
const jobMatch = fileName.match(jobPattern);

if (jobMatch) {
  const nameParts = jobMatch[1].split('_');
  const extractedName = nameParts
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
  console.log('✅ Extracted name from job-suffixed file:', extractedName);
}

// Test phone extraction with the problematic numbers
const phoneText = 'phone: 0320001005 mobile: 06320001006';
console.log('\n📱 Testing phone extraction:');
console.log('Phone text:', phoneText);

const phonePattern = /\b(?:\+84|84)?[\s\-.()]?0?(3[2-9]|5[25689]|7[06-9]|8[1-689]|9[0-46-9])\d{7,8}\b/g;
const phoneMatches = phoneText.match(phonePattern);
console.log('Found phones:', phoneMatches);

// Filter out date-like patterns
if (phoneMatches) {
  const validPhones = phoneMatches.filter(phone => {
    const cleanPhone = phone.replace(/[^\d]/g, '');
    // Exclude patterns that look like dates or corrupted data
    const datePatterns = [
      /^[12]\d{7}$/, // 8-digit dates
      /^0?[12]\d{7}$/, // 9-digit dates
      /^320001\d{3}$/, // Specific corrupted pattern
    ];
    
    return !datePatterns.some(pattern => pattern.test(cleanPhone));
  });
  
  console.log('Valid phones after filtering:', validPhones);
}

console.log('\n✅ Pattern testing completed!');
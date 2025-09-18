// Test EmailFormatConverter với rules mới
const { readFileSync } = require('fs');
const path = require('path');

// Simulate the EmailFormatConverter logic
function testPlaintextToHtml(plaintext) {
    if (!plaintext) return '';

    let html = plaintext;

    // Remove any existing HTML tags completely
    html = html.replace(/<[^>]*>/g, '');

    // Remove ALL separator lines and decorations completely
    html = html.replace(/^[═\-_*]+$/gm, '');
    html = html.replace(/^[│┌┐└┘├┤┬┴┼]+$/gm, '');

    // Normalize line breaks
    html = html.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    html = html.replace(/\n\s*\n\s*\n/g, '\n\n');

    // No title/company formatting - emails start directly with "Kính gửi"

    // Auto-bold ALL variables {{}} per hr_email_rules_updated (1).md
    html = html.replace(/\{\{([^}]+)\}\}/g, '<strong>{{$1}}</strong>');

    // Bold other important text but remove ** markers
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Bold company name when it appears
    html = html.replace(/(Công ty TNHH Kiên Thành Tín|CÔNG TY TNHH KIÊN THÀNH TÍN|Kiên Thành Tín)/g, '<strong>$1</strong>');

    // Convert to simple HTML with natural line breaks
    html = html
        .replace(/\n\n/g, '<br><br>')  // Double line breaks for paragraphs
        .replace(/\n/g, '<br>');       // Single line breaks

    // Ensure proper bullet point indentation
    html = html.replace(/(\s{3})([•-]) (.+)/g, '<div style="margin-left: 20px; color: #000;">$2 $3</div>');

    // Wrap in simple div with natural email styling - ensure all text is black
    return `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #000000; max-width: 600px;">${html}</div>`;
}

// Test with sample template content (new format - no ** around variables)
const sampleTemplate = `Kính gửi: Anh/Chị {{candidateName}},

Công ty TNHH Kiên Thành Tín xin chân thành cảm ơn {{candidateName}} đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí {{position}}.

Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của {{candidateName}}. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng {{candidateName}} ở thời điểm này.

Hồ sơ của {{candidateName}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.

Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng {{candidateName}} tại Kiên Thành Tín trong thời gian tới.

Kính chúc {{candidateName}} luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Liên hệ:
Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com`;

console.log('🧪 Testing EmailFormatConverter with new rules...\n');

console.log('📝 Input template (new format - no ** around variables):');
console.log('First 200 chars:', sampleTemplate.substring(0, 200) + '...\n');

console.log('🔄 Converting to HTML...');
const htmlOutput = testPlaintextToHtml(sampleTemplate);

console.log('\n📧 HTML Output:');
console.log(htmlOutput);

console.log('\n✅ Key checks:');
console.log('1. Variables bold:', htmlOutput.includes('<strong>{{candidateName}}</strong>') ? '✅' : '❌');
console.log('2. Company name bold:', htmlOutput.includes('<strong>Công ty TNHH Kiên Thành Tín</strong>') ? '✅' : '❌');
console.log('3. No ** visible:', !htmlOutput.includes('**') ? '✅' : '❌');
console.log('4. Proper styling:', htmlOutput.includes('font-family: Arial') ? '✅' : '❌');
console.log('5. Black color:', htmlOutput.includes('color: #000000') ? '✅' : '❌');

console.log('\n🎯 Sample with variable substitution:');
const withVariables = sampleTemplate
    .replace(/{{candidateName}}/g, 'Anh Hoàng An')
    .replace(/{{position}}/g, 'Nhân viên Công nghệ (IT)');

const htmlWithVars = testPlaintextToHtml(withVariables);
console.log('First 300 chars:', htmlWithVars.substring(0, 300) + '...');

console.log('\n✅ Variable substitution checks:');
console.log('1. Name appears bold:', htmlWithVars.includes('<strong>Anh Hoàng An</strong>') ? '✅' : '❌');
console.log('2. Position appears bold:', htmlWithVars.includes('<strong>Nhân viên Công nghệ (IT)</strong>') ? '✅' : '❌');
console.log('3. No leftover variables:', !htmlWithVars.includes('{{') ? '✅' : '❌');
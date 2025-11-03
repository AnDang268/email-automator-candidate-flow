/**
 * Test if email signature pattern matches correctly
 */

const testTemplate = `Kính gửi: Anh/Chị Dang Hoang An,

Bộ phận Hành chính – Nhân sự CÔNG TY TNHH KIÊN THÀNH TÍN trân trọng cảm ơn Dang Hoang An đã quan tâm và gửi hồ sơ ứng tuyển vị trí NV Công nghệ tại công ty chúng tôi.

Sau khi xem xét hồ sơ của Dang Hoang An, chúng tôi rất vui mừng thông báo rằng Dang Hoang An đã vượt qua vòng sơ tuyển và được mời tham gia vòng phỏng vấn trực tiếp.

Chi tiết phỏng vấn:
Thời gian phỏng vấn:
Địa điểm: 66 An Dương Vương, Phường An Lạc, TP.HCM
Người phỏng vấn: Bộ phận Hành chính - Nhân sự

Lưu ý quan trọng:

   • Vui lòng có mặt trước 15 phút so với giờ hẹn
   • Mang theo CV bản gốc và các giấy tờ liên quan
   • Trang phục lịch sự, chuyên nghiệp
   • Nếu có thay đổi lịch trình, vui lòng liên hệ trước

Chúng tôi rất mong được gặp gỡ và tìm hiểu thêm về Dang Hoang An. Hy vọng buổi phỏng vấn sẽ diễn ra thuận lợi và thành công.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự`;

// Simulate plaintextToHtml conversion
let html = testTemplate;

// Convert line breaks
html = html.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
html = html
  .replace(/\n\n/g, '<br><br>')
  .replace(/\n/g, '<br>');

console.log('📧 Template after line break conversion:');
console.log('─'.repeat(80));
console.log(html);
console.log('─'.repeat(80));
console.log();

// Test Pattern 6
const pattern6 = /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự)$/;

console.log('🔍 Testing Pattern 6:');
console.log('Pattern:', pattern6.source);
console.log('Test string ending:', html.substring(html.length - 100));
console.log();

if (pattern6.test(html)) {
  console.log('✅ Pattern 6 MATCHES!');
  console.log();

  const replaced = html.replace(pattern6, '[HTML_SIGNATURE_HERE]');
  console.log('📧 After replacement:');
  console.log('─'.repeat(80));
  console.log(replaced.substring(replaced.length - 200));
  console.log('─'.repeat(80));
} else {
  console.log('❌ Pattern 6 DOES NOT MATCH');
  console.log();
  console.log('🔍 Debugging info:');
  console.log('Last 150 chars:', JSON.stringify(html.substring(html.length - 150)));
  console.log();

  // Try to find what's at the end
  if (html.endsWith('Bộ phận Hành chính – Nhân sự')) {
    console.log('✅ Ends with "Bộ phận Hành chính – Nhân sự"');
  } else {
    console.log('❌ Does NOT end with "Bộ phận Hành chính – Nhân sự"');
  }

  if (html.includes('Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự')) {
    console.log('✅ Contains the signature pattern (but not at end)');
  } else {
    console.log('❌ Does NOT contain the signature pattern at all');
  }
}

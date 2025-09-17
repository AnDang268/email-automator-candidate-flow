// Test natural email format conversion - plain JS version

// Convert plaintext email to natural HTML format (like normal email composition)
const convertPlaintextToHTML = (plaintext) => {
  if (!plaintext) return '';

  let html = plaintext;

  // Normalize line breaks
  html = html.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Remove all separator lines completely (═══════)
  html = html.replace(/^═+$/gm, '');

  // Remove extra empty lines after removing separators
  html = html.replace(/\n\s*\n\s*\n/g, '\n\n');

  // Convert email subject/headers naturally (THƯ MỜI PHỎNG VẤN)
  html = html.replace(/^(THƯ MỜI[^:\n]+)$/gm, '<div><strong>$1</strong></div>');

  // Convert company name naturally
  html = html.replace(/^(CÔNG TY[^:\n]+)$/gm, '<div><strong>$1</strong></div>');

  // Convert section headers naturally - but make them look like email subjects
  html = html.replace(/^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s:]{8,})$/gm,
    '<div><br><strong>$1</strong></div>');

  // Convert bullet points to natural style (keep the • character)
  html = html.replace(/^•\s*(.+)$/gm, '<div>• $1</div>');

  // Handle position highlights more naturally (>>> content <<<)
  html = html.replace(/>>>\s*(.+?)\s*<<</g, '<div><br><strong>>> $1 <<<</strong><br></div>');

  // Split into paragraphs and wrap each naturally
  const paragraphs = html.split(/\n\s*\n/);
  html = paragraphs
    .filter(p => p.trim())
    .map(paragraph => {
      const trimmed = paragraph.trim();

      // Skip if already has HTML tags
      if (trimmed.includes('<div>')) {
        return trimmed;
      }

      // Convert single line breaks within paragraphs to <br>
      const withBreaks = trimmed.replace(/\n/g, '<br>');

      // Wrap in div for natural spacing
      return `<div>${withBreaks}</div>`;
    })
    .join('<br>'); // Add line breaks between sections for natural spacing

  // Final cleanup for natural email appearance
  html = html
    .replace(/<\/div><br><div>/g, '</div><div>') // Clean up consecutive div breaks
    .replace(/<br><br>/g, '<br>') // Remove double breaks
    .replace(/^<br>|<br>$/g, ''); // Remove leading/trailing breaks

  return html;
};

const testPlaintext = `THƯ MỜI PHỎNG VẤN

CÔNG TY TNHH KIÊN THÀNH TÍN

Thân gửi Anh/Chị Thý Ngọc,

Công ty TNHH KIÊN THÀNH TÍN trân trọng gửi lời chào đến Anh/Chị.
Chúng tôi gửi lời cảm ơn đến Anh/Chị vì sự quan tâm và thời gian Anh/Chị đã dành cho việc ứng tuyển vào vị trí HR Specialist tại công ty chúng tôi.

THÔNG TIN BUỔI PHỎNG VẤN

• Vị trí tuyển dụng: HR Specialist
• Thời gian: 14:00, ngày 17/9/2025
• Địa điểm: 66 An Dương Vương, P. An Lạc, TP. HCM
• Người phỏng vấn: Bộ phận Nhân sự

HƯỚNG DẪN ĐẾN ĐỊA ĐIỂM

66 An Dương Vương, P. An Lạc, TP. HCM (Đối diện cổng sau công viên Phú Lâm – phía trước cổng có bảng giữ xe ô tô 24/7, cổng màu xanh, vào cổng quẹo trái ngay)

VUI LÒNG XÁC NHẬN THAM DỰ

Anh/Chị vui lòng xác nhận lại thời gian tham dự qua email này để chúng tôi có thể chuẩn bị tốt nhất cho buổi phỏng vấn. LIÊN HỆ HỖ TRỢ

Nếu Anh/Chị có bất kỳ thay đổi nào hoặc cần hỗ trợ thêm, vui lòng liên hệ với Hr Team theo số điện thoại 0123456789

CHÚC Anh/Chị MỘT BUỔI PHỎNG VẤN SUÔN SẺ VÀ THÀNH CÔNG Trân trọng, HR Manager, Trưởng phòng Nhân sự Bộ phận Hành chính – Nhân sự CÔNG TY TNHH KIÊN THÀNH TÍN

Chúng tôi rất mong được gặp bạn! Email: nhansu@kienthanhtin.com | Điện thoại: 0123456789 | Website: www.kienthanhtin.com`;

console.log('=== ORIGINAL PLAINTEXT ===');
console.log(testPlaintext);

console.log('\n=== CONVERTED TO NATURAL HTML ===');
const convertedHtml = convertPlaintextToHTML(testPlaintext);
console.log(convertedHtml);

console.log('\n=== EXAMPLE OF HOW IT LOOKS IN EMAIL ===');
console.log('Now the email will look like a natural email composition instead of a formal document with borders and styling.');
console.log('The content will flow naturally like when someone types an email manually.');
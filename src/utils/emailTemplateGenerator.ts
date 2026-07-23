/**
 * ⚠️ DEPRECATED & RULE VIOLATION: DO NOT USE
 *
 * According to project rules (.claude/CLAUDE.md):
 * - Email templates MUST come from database (email_templates table)
 * - Hardcoded email generation is NOT allowed
 *
 * Use EnhancedEmailTemplateService.getAllTemplates() instead.
 * See docs/EMAIL_SYSTEM.md for correct implementation.
 */

export interface EmailData {
  candidateName: string;
  position: string;
  interviewDate?: string;
  interviewLocation?: string;
  interviewer?: string;
  startDate?: string;
  salary?: string;
  contactPerson?: string;
  contactPhone?: string;
}

// @deprecated DO NOT USE - Violates project rules
export const generateJobOfferEmail = (data: EmailData): string => {
  console.error(
    `⛔ DEPRECATED: generateJobOfferEmail() called. This violates project rules. Use database templates instead.`,
  );
  return "";
  return `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời nhận việc</title>
    <style>
        body {
            font-family: 'Times New Roman', serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #ffffff;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .title {
            font-size: 24px;
            font-weight: bold;
            text-transform: uppercase;
            margin-bottom: 10px;
            color: #000;
        }
        .divider {
            border-top: 2px solid #000;
            margin: 20px 0;
        }
        .company-name {
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 20px;
        }
        .salutation {
            font-weight: bold;
            margin-bottom: 20px;
        }
        .position-highlight {
            background-color: #ffffcc;
            padding: 10px;
            border: 2px solid #ffcc00;
            text-align: center;
            font-weight: bold;
            font-size: 18px;
            margin: 20px 0;
        }
        .section-title {
            font-weight: bold;
            font-size: 16px;
            margin: 25px 0 15px 0;
            color: #000;
        }
        .info-item {
            margin: 8px 0;
            padding-left: 20px;
        }
        .info-item strong {
            color: #000;
        }
        .document-list {
            margin: 15px 0;
        }
        .document-item {
            margin: 8px 0;
            padding-left: 20px;
        }
        .important-note {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .welcome-message {
            background-color: #d4edda;
            border: 1px solid #c3e6cb;
            padding: 15px;
            margin: 20px 0;
            text-align: center;
            font-weight: bold;
            color: #155724;
        }
        .signature {
            margin-top: 30px;
        }
        .signature-line {
            margin: 5px 0;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 14px;
            color: #666;
        }
        .contact-info {
            margin-top: 10px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời nhận việc</div>
        <div class="divider"></div>
    </div>


    <div class="salutation">
        Chúc mừng ${data.candidateName}<br>
        Kính gửi: ${data.candidateName},
    </div>

    <p>
        Bộ phận Hành chính – Nhân sự xin gửi lời chúc mừng đến ${data.candidateName} 
        đã được đánh giá cao về kỹ năng, thái độ và sự phù hợp với vị trí công việc.
    </p>

    <div class="position-highlight">
        >>> ${data.position} <<<
    </div>

    <p>
        Chúng tôi trân trọng mời ${data.candidateName} gia nhập đội ngũ nhân viên Kiên Thành Tín để cùng phát triển bền vững.
    </p>

    <div class="section-title">THÔNG TIN NHẬN VIỆC CỤ THỂ:</div>
    <div class="divider"></div>

    <div class="info-item">
        <strong>• Thời gian nhận việc:</strong> ${data.startDate || "Sẽ thông báo sau"}
    </div>
    <div class="info-item">
        <strong>• Địa điểm:</strong> ${data.interviewLocation || "66 An Dương Vương, P. An Lạc, TP. HCM"}
    </div>
    <div class="info-item">
        <strong>• Người liên hệ:</strong> ${data.contactPerson || "Chị Ngọc"} – ${data.contactPhone || "0919 534 349"}
    </div>
    <div class="info-item">
        <strong>• Mức lương:</strong> ${data.salary || "Sẽ thông báo sau"}
    </div>

    <div class="section-title">HỒ SƠ CẦN BỔ SUNG KHI NHẬN VIỆC:</div>
    <div class="divider"></div>

    <div class="document-list">
        <div class="document-item">01 Đơn xin việc (bản chính)</div>
        <div class="document-item">01 Sơ yếu lý lịch có xác nhận của địa phương</div>
        <div class="document-item">01 Bản sao CCCD (sao y công chứng)</div>
        <div class="document-item">01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)</div>
        <div class="document-item">01 Bản sao bằng cấp/chứng chỉ liên quan</div>
        <div class="document-item">01 Ảnh thẻ 3x4 (file hoặc bản in)</div>
        <div class="document-item">Tài khoản ngân hàng Sacombank - công ty chuyển lương qua ngân hàng này</div>
    </div>

    <div class="section-title">GHI CHÚ QUAN TRỌNG:</div>
    <div class="divider"></div>

    <div class="important-note">
        <p>
            Nếu có thắc mắc hoặc cần điều chỉnh thông tin, vui lòng phản hồi sớm để chúng tôi hỗ trợ.
        </p>
        <div class="welcome-message">
            CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN ${data.candidateName} GIA NHẬP ĐẠI GIA ĐÌNH KIÊN THÀNH TÍN!
        </div>
        <p>Chúc ${data.candidateName} thành công!</p>
    </div>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự, HR Manager</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>Kiên Thành Tín</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với Kiên Thành Tín!</strong></div>
        <div class="contact-info">
            Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com
        </div>
    </div>
</body>
</html>
  `;
};

export const generateInterviewEmail = (data: EmailData): string => {
  return `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời phỏng vấn</title>
    <style>
        body {
            font-family: 'Times New Roman', serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #ffffff;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .title {
            font-size: 24px;
            font-weight: bold;
            text-transform: uppercase;
            margin-bottom: 10px;
            color: #000;
        }
        .divider {
            border-top: 2px solid #000;
            margin: 20px 0;
        }
        .company-name {
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 20px;
        }
        .salutation {
            font-weight: bold;
            margin-bottom: 20px;
        }
        .position-highlight {
            background-color: #e3f2fd;
            padding: 10px;
            border: 2px solid #2196f3;
            text-align: center;
            font-weight: bold;
            font-size: 18px;
            margin: 20px 0;
        }
        .section-title {
            font-weight: bold;
            font-size: 16px;
            margin: 25px 0 15px 0;
            color: #000;
        }
        .info-item {
            margin: 8px 0;
            padding-left: 20px;
        }
        .info-item strong {
            color: #000;
        }
        .important-note {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .signature {
            margin-top: 30px;
        }
        .signature-line {
            margin: 5px 0;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 14px;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời phỏng vấn</div>
        <div class="divider"></div>
    </div>


    <div class="salutation">
        Kính gửi: ${data.candidateName},
    </div>

    <p>
        Bộ phận Hành chính – Nhân sự xin gửi lời chúc mừng đến ${data.candidateName} 
        đã được chọn để tham gia phỏng vấn cho vị trí công việc.
    </p>

    <div class="position-highlight">
        >>> ${data.position} <<<
    </div>

    <div class="section-title">CHI TIẾT PHỎNG VẤN:</div>
    <div class="divider"></div>

    <div class="info-item">
        <strong>• Thời gian:</strong> ${data.interviewDate || "Sẽ thông báo sau"}
    </div>
    <div class="info-item">
        <strong>• Địa điểm:</strong> ${data.interviewLocation || "66 An Dương Vương, P. An Lạc, TP. HCM"}
    </div>
    <div class="info-item">
        <strong>• Người phỏng vấn:</strong> ${data.interviewer || "HR Manager"}
    </div>
    <div class="info-item">
        <strong>• Liên hệ:</strong> ${data.contactPerson || "Chị Ngọc"} – ${data.contactPhone || "0919 534 349"}
    </div>

    <div class="important-note">
        <p><strong>Lưu ý:</strong></p>
        <ul>
            <li>Vui lòng đến trước 15 phút so với giờ hẹn</li>
            <li>Mang theo CV và các giấy tờ liên quan</li>
            <li>Trang phục lịch sự, chuyên nghiệp</li>
            <li>Nếu có thay đổi, vui lòng liên hệ sớm</li>
        </ul>
    </div>

    <p>
        Chúng tôi rất mong được gặp ${data.candidateName} và hy vọng buổi phỏng vấn sẽ diễn ra tốt đẹp.
    </p>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>Kiên Thành Tín</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với Kiên Thành Tín!</strong></div>
        <div>Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com</div>
    </div>
</body>
</html>
  `;
};

export const generateRejectionEmail = (data: EmailData): string => {
  return `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thông báo kết quả ứng tuyển</title>
    <style>
        body {
            font-family: 'Times New Roman', serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #ffffff;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .title {
            font-size: 24px;
            font-weight: bold;
            text-transform: uppercase;
            margin-bottom: 10px;
            color: #000;
        }
        .divider {
            border-top: 2px solid #000;
            margin: 20px 0;
        }
        .company-name {
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 20px;
        }
        .salutation {
            font-weight: bold;
            margin-bottom: 20px;
        }
        .position-highlight {
            background-color: #ffebee;
            padding: 10px;
            border: 2px solid #f44336;
            text-align: center;
            font-weight: bold;
            font-size: 18px;
            margin: 20px 0;
        }
        .thank-you-note {
            background-color: #f3e5f5;
            border: 1px solid #e1bee7;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .future-opportunity {
            background-color: #e8f5e8;
            border: 1px solid #c8e6c9;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .signature {
            margin-top: 30px;
        }
        .signature-line {
            margin: 5px 0;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 14px;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thông báo kết quả ứng tuyển</div>
        <div class="divider"></div>
    </div>


    <div class="salutation">
        Kính gửi: ${data.candidateName},
    </div>

    <p>
        Cảm ơn ${data.candidateName} đã quan tâm đến vị trí công việc tại công ty chúng tôi.
    </p>

    <div class="position-highlight">
        >>> ${data.position} <<<
    </div>

    <div class="thank-you-note">
        <p>
            Sau khi xem xét kỹ lưỡng hồ sơ và quá trình phỏng vấn của ${data.candidateName}, 
            chúng tôi rất tiếc phải thông báo rằng chúng tôi không thể tiến hành với đơn ứng tuyển 
            của ${data.candidateName} vào lúc này.
        </p>
    </div>

    <div class="future-opportunity">
        <p>
            <strong>Chúng tôi đánh giá cao:</strong>
        </p>
        <ul>
            <li>Sự quan tâm của ${data.candidateName} đến công ty chúng tôi</li>
            <li>Thời gian và công sức ${data.candidateName} đã dành cho quá trình ứng tuyển</li>
            <li>Những kỹ năng và kinh nghiệm ${data.candidateName} đã chia sẻ</li>
        </ul>
        <p>
            Chúng tôi sẽ lưu hồ sơ của ${data.candidateName} và có thể liên hệ lại trong tương lai 
            khi có vị trí phù hợp.
        </p>
    </div>

    <p>
        Chúng tôi chúc ${data.candidateName} thành công trong sự nghiệp và tìm được cơ hội phù hợp.
    </p>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>Kiên Thành Tín</strong></div>
    </div>

    <div class="footer">
        <div><strong>Cảm ơn bạn đã quan tâm đến Kiên Thành Tín!</strong></div>
        <div>Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com</div>
    </div>
</body>
</html>
  `;
};

export const generateEmailByType = (
  type: "INTERVIEW" | "ACCEPT" | "REJECT",
  data: EmailData,
): string => {
  switch (type) {
    case "INTERVIEW":
      return generateInterviewEmail(data);
    case "ACCEPT":
      return generateJobOfferEmail(data);
    case "REJECT":
      return generateRejectionEmail(data);
    default:
      return generateInterviewEmail(data);
  }
};

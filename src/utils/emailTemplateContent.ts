/**
 * 📧 Email Template Content (DEPRECATED)
 *
 * ⚠️ DEPRECATED & RULE VIOLATION: DO NOT USE
 *
 * According to project rules (.claude/CLAUDE.md):
 * - Email templates MUST come from database (email_templates table)
 * - Hardcoded templates are NOT allowed
 *
 * This file is kept only for reference. Use EnhancedEmailTemplateService instead.
 * See docs/EMAIL_SYSTEM.md for correct implementation.
 */

// @deprecated DO NOT USE - Violates project rules
export const getEmailTemplateContent = (templateCode: string): string => {
  console.error(
    `⛔ DEPRECATED: getEmailTemplateContent() called with ${templateCode}. This violates project rules. Use database templates instead.`,
  );
  return "";
  switch (templateCode) {
    case "TEMPLATE_INTERVIEW_INVITATION":
      return `THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════

Thân gửi {{candidateTitle}} {{candidateName}},

Công ty trân trọng gửi lời chào đến {{candidateTitle}}.
Chúng tôi gửi lời cảm ơn đến {{candidateTitle}} vì sự quan tâm và thời gian {{candidateTitle}} đã dành cho việc ứng tuyển vào vị trí {{position}} tại công ty chúng tôi.
THÔNG TIN BUỔI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
• Vị trí tuyển dụng: {{position}}
• Thời gian: {{interviewTime}}, ngày {{interviewDate}}
• Địa điểm: {{interviewLocation}}  
• Người phỏng vấn: {{interviewer}}

HƯỚNG DẪN ĐẾN ĐỊA ĐIỂM:
════════════════════════════════════════════════════════════════════════════════
{{interviewLocation}}
(Đối diện cổng sau công viên Phú Lâm – phía trước cổng có bảng giữ xe ô tô 24/7, cổng màu xanh, vào cổng quẹo trái ngay)

VUI LÒNG XÁC NHẬN THAM DỰ
{{candidateTitle}} vui lòng xác nhận lại thời gian tham dự qua email này để chúng tôi có thể chuẩn bị tốt nhất cho buổi phỏng vấn.
LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
Nếu {{candidateTitle}} có bất kỳ thay đổi nào hoặc cần hỗ trợ thêm, vui lòng liên hệ với {{contactPerson}} theo số điện thoại {{contactPhone}}

CHÚNG TÔI CHÚC {{candidateTitle}} MỘT BUỔI PHỎNG VẤN SUÔN SẺ VÀ THÀNH CÔNG

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Chúng tôi rất mong được gặp bạn!
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}`;

    case "TEMPLATE_JOB_OFFER":
      return `THƯ MỜI NHẬN VIỆC
════════════════════════════════════════════════════════════════════════════════

CHÚC MỪNG {{candidateTitle}} {{candidateName}}

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự trân trọng gửi lời "Chúc mừng" đến {{candidateTitle}} vì đã được Ban Phỏng vấn đánh giá cao về kỹ năng, thái độ và sự phù hợp với tiêu chí tuyển dụng cho vị trí:

>>> {{position}} <<<

Thông qua thư mời này, Công ty kính mời {{candidateTitle}} {{candidateName}} gia nhập đội ngũ nhân sự của Kiên Thành Tín, cùng đồng hành và phát triển bền vững.
THÔNG TIN NHẬN VIỆC CỤ THỂ:
════════════════════════════════════════════════════════════════════════════════
• Thời gian nhận việc: {{startDate}} {{startTime}}
• Địa điểm: {{workLocation}}
• Người liên hệ: {{contactPerson}} – {{contactPhone}}
• Mức lương: {{salaryOffer}}

HỒ SƠ CẦN BỔ SUNG KHI NHẬN VIỆC:
════════════════════════════════════════════════════════════════════════════════
- 01 Đơn xin việc (bản chính)
- 01 Sơ yếu lý lịch có xác nhận của địa phương
- 01 Bản sao CCCD (sao y công chứng)
- 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
- 01 Bản sao bằng cấp/chứng chỉ liên quan
- 01 Ảnh thẻ 3x4 (file hoặc bản in)
- Tài khoản ngân hàng Sacombank - công ty chuyển lương qua ngân hàng này

GHI CHÚ QUAN TRỌNG:
════════════════════════════════════════════════════════════════════════════════
Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, {{candidateTitle}} vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.
CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateTitle}} {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH KIÊN THÀNH TÍN!
Chúc {{candidateTitle}} luôn thành công và nhiều thuận lợi trong hành trình mới.

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Chào mừng bạn đến với Kiên Thành Tín!
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}`;

    case "TEMPLATE_POLITE_REJECTION":
      return `THÔNG BÁO KẾT QUẢ TRAO ĐỔI
════════════════════════════════════════════════════════════════════════════════

Kính gửi {{candidateTitle}} {{candidateName}},

Chúng tôi chân thành cảm ơn {{candidateTitle}} đã dành thời gian trao đổi cùng đại diện công ty trong thời gian vừa qua.

Chúng tôi rất trân trọng những chia sẻ thẳng thắn và góc nhìn chuyên môn của {{candidateTitle}} trong buổi trao đổi về vị trí:

>>> {{position}} <<<

Sau khi cân nhắc các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateTitle}}.

Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateTitle}} trong tương lai.
KÍNH CHÚC {{candidateTitle}} LUÔN MẠNH KHỎE VÀ THÀNH CÔNG TRÊN CON ĐƯỜNG SỰ NGHIỆP!

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}`;

    case "TEMPLATE_USER_ACTIVATION":
      return `CHÀO MỪNG BẠN ĐẾN VỚI HỆ THỐNG!
════════════════════════════════════════════════════════════════════════════════

Xin chào {{full_name}},

Cảm ơn bạn đã đăng ký tài khoản với chúng tôi!

Để hoàn tất quá trình đăng ký và kích hoạt tài khoản, vui lòng nhấp vào liên kết bên dưới:

🔗 KÍCH HOẠT TÀI KHOẢN: {{activation_url}}

Sau khi kích hoạt, bạn có thể:
════════════════════════════════════════════════════════════════════════════════
✓ Đăng nhập vào hệ thống
✓ Quản lý hồ sơ cá nhân
✓ Sử dụng đầy đủ các tính năng

THÔNG TIN TÀI KHOẢN:
════════════════════════════════════════════════════════════════════════════════
• Email: {{email}}
• Tên: {{full_name}}
• Ngày đăng ký: {{registration_date}}

Nếu bạn gặp khó khăn trong việc kích hoạt tài khoản, vui lòng liên hệ với chúng tôi.

Trân trọng,
Đội ngũ hỗ trợ
{{company_name}}

════════════════════════════════════════════════════════════════════════════════
Email: {{support_email}} | Website: {{company_website}}`;

    case "TEMPLATE_PASSWORD_RESET":
      return `YÊU CẦU ĐẶT LẠI MẬT KHẨU
════════════════════════════════════════════════════════════════════════════════

Xin chào {{full_name}},

Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.

Để đặt lại mật khẩu, vui lòng nhấp vào liên kết bên dưới:

🔗 ĐẶTT LẠI MẬT KHẨU: {{reset_url}}

Liên kết này sẽ hết hạn sau 24 giờ vì lý do bảo mật.

Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.

HƯỚNG DẪN:
════════════════════════════════════════════════════════════════════════════════
1. Nhấp vào liên kết trên
2. Nhập mật khẩu mới
3. Xác nhận mật khẩu mới
4. Hoàn tất

Trân trọng,
Đội ngũ hỗ trợ
{{company_name}}

════════════════════════════════════════════════════════════════════════════════
Email: {{support_email}} | Website: {{company_website}}`;

    case "TEMPLATE_FORGOT_PASSWORD":
      return `KHÔI PHỤC MẬT KHẨU
════════════════════════════════════════════════════════════════════════════════

Xin chào {{full_name}},

Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản của bạn.

Để tạo mật khẩu mới, vui lòng nhấp vào liên kết bên dưới:

🔗 TẠO MẬT KHẨU MỚI: {{recovery_url}}

Liên kết này chỉ có hiệu lực trong 1 giờ.

BƯỚC THỰC HIỆN:
════════════════════════════════════════════════════════════════════════════════
1. Nhấp vào liên kết khôi phục
2. Nhập mật khẩu mới (tối thiểu 8 ký tự)
3. Xác nhận mật khẩu
4. Đăng nhập với mật khẩu mới

LƯU Ý BẢO MẬT:
════════════════════════════════════════════════════════════════════════════════
• Không chia sẻ liên kết này với ai khác
• Nếu không phải bạn yêu cầu, vui lòng bỏ qua email này
• Liên hệ ngay nếu nghi ngờ tài khoản bị xâm phạm

Trân trọng,
Đội ngũ bảo mật
{{company_name}}

════════════════════════════════════════════════════════════════════════════════
Hotline: {{support_phone}} | Email: {{support_email}}`;

    default:
      return "";
  }
};

// HTML versions of email templates (OPTIONAL)
export const getEmailTemplateHTML = (templateCode: string): string => {
  switch (templateCode) {
    case "TEMPLATE_INTERVIEW_INVITATION":
      return `<!DOCTYPE html>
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
        Kính gửi: {{candidateTitle}} {{candidateName}},
    </div>

    <p>
        Bộ phận Hành chính – Nhân sự CÔNG TY TNHH KIÊN THÀNH TÍN xin gửi lời chúc mừng đến {{candidateName}} 
        đã được chọn để tham gia phỏng vấn cho vị trí công việc.
    </p>

    <div class="position-highlight">
        >>> {{position}} <<<
    </div>

    <div class="section-title">CHI TIẾT PHỎNG VẤN:</div>
    <div class="divider"></div>

    <div class="info-item">
        <strong>• Thời gian:</strong> {{interviewDate}}
    </div>
    <div class="info-item">
        <strong>• Địa điểm:</strong> {{interviewLocation}}
    </div>
    <div class="info-item">
        <strong>• Người phỏng vấn:</strong> {{interviewer}}
    </div>
    <div class="info-item">
        <strong>• Liên hệ:</strong> {{contactPerson}} – {{contactPhone}}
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
        Chúng tôi rất mong được gặp {{candidateName}} và hy vọng buổi phỏng vấn sẽ diễn ra tốt đẹp.
    </p>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với Kiên Thành Tín!</strong></div>
        <div>Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com</div>
    </div>
</body>
</html>`;

    case "TEMPLATE_JOB_OFFER":
      return `<!DOCTYPE html>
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
        Chúc mừng {{candidateName}}<br>
        Kính gửi: {{candidateName}},
    </div>

    <p>
        Bộ phận Hành chính – Nhân sự CÔNG TY TNHH KIÊN THÀNH TÍN xin gửi lời chúc mừng đến {{candidateName}} 
        đã được đánh giá cao về kỹ năng, thái độ và sự phù hợp với vị trí công việc.
    </p>

    <div class="position-highlight">
        >>> {{position}} <<<
    </div>

    <p>
        Chúng tôi trân trọng mời {{candidateName}} gia nhập đội ngũ nhân viên Kiên Thành Tín để cùng phát triển bền vững.
    </p>

    <div class="section-title">THÔNG TIN NHẬN VIỆC CỤ THỂ:</div>
    <div class="divider"></div>

    <div class="info-item">
        <strong>• Thời gian nhận việc:</strong> {{startDate}}
    </div>
    <div class="info-item">
        <strong>• Địa điểm:</strong> {{interviewLocation}}
    </div>
    <div class="info-item">
        <strong>• Người liên hệ:</strong> {{contactPerson}} – {{contactPhone}}
    </div>
    <div class="info-item">
        <strong>• Mức lương:</strong> {{salary}}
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
            CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH KIÊN THÀNH TÍN!
        </div>
        <p>Chúc {{candidateName}} thành công!</p>
    </div>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự, HR Manager</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với Kiên Thành Tín!</strong></div>
        <div class="contact-info">
            Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com
        </div>
    </div>
</body>
</html>`;

    case "TEMPLATE_POLITE_REJECTION":
      return `<!DOCTYPE html>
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
        Kính gửi: {{candidateTitle}} {{candidateName}},
    </div>

    <p>
        Cảm ơn {{candidateName}} đã quan tâm đến vị trí công việc tại CÔNG TY TNHH KIÊN THÀNH TÍN.
    </p>

    <div class="position-highlight">
        >>> {{position}} <<<
    </div>

    <div class="thank-you-note">
        <p>
            Sau khi xem xét kỹ lưỡng hồ sơ và quá trình phỏng vấn của {{candidateName}}, 
            chúng tôi rất tiếc phải thông báo rằng chúng tôi không thể tiến hành với đơn ứng tuyển 
            của {{candidateName}} vào lúc này.
        </p>
    </div>

    <div class="future-opportunity">
        <p>
            <strong>Chúng tôi đánh giá cao:</strong>
        </p>
        <ul>
            <li>Sự quan tâm của {{candidateName}} đến công ty chúng tôi</li>
            <li>Thời gian và công sức {{candidateName}} đã dành cho quá trình ứng tuyển</li>
            <li>Những kỹ năng và kinh nghiệm {{candidateName}} đã chia sẻ</li>
        </ul>
        <p>
            Chúng tôi sẽ lưu hồ sơ của {{candidateName}} và có thể liên hệ lại trong tương lai 
            khi có vị trí phù hợp.
        </p>
    </div>

    <p>
        Chúng tôi chúc {{candidateName}} thành công trong sự nghiệp và tìm được cơ hội phù hợp.
    </p>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></div>
    </div>

    <div class="footer">
        <div><strong>Cảm ơn bạn đã quan tâm đến Kiên Thành Tín!</strong></div>
        <div>Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com</div>
    </div>
</body>
</html>`;

    case "TEMPLATE_USER_ACTIVATION":
      return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kích hoạt tài khoản</title>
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
        .welcome-message {
            background-color: #e3f2fd;
            border: 1px solid #2196f3;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .activation-link {
            background-color: #4caf50;
            color: white;
            padding: 15px;
            text-align: center;
            border-radius: 5px;
            margin: 20px 0;
        }
        .activation-link a {
            color: white;
            text-decoration: none;
            font-weight: bold;
        }
        .features-list {
            background-color: #f9f9f9;
            border: 1px solid #ddd;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .account-info {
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
        <div class="title">Chào mừng bạn đến với hệ thống!</div>
        <div class="divider"></div>
    </div>

    <div class="welcome-message">
        <p><strong>Xin chào {{full_name}},</strong></p>
        <p>Cảm ơn bạn đã đăng ký tài khoản với chúng tôi!</p>
    </div>

    <p>
        Để hoàn tất quá trình đăng ký và kích hoạt tài khoản, vui lòng nhấp vào liên kết bên dưới:
    </p>

    <div class="activation-link">
        <a href="{{activation_url}}">🔗 KÍCH HOẠT TÀI KHOẢN</a>
    </div>

    <div class="features-list">
        <p><strong>Sau khi kích hoạt, bạn có thể:</strong></p>
        <ul>
            <li>✓ Đăng nhập vào hệ thống</li>
            <li>✓ Quản lý hồ sơ cá nhân</li>
            <li>✓ Sử dụng đầy đủ các tính năng</li>
        </ul>
    </div>

    <div class="account-info">
        <p><strong>THÔNG TIN TÀI KHOẢN:</strong></p>
        <ul>
            <li>• Email: {{email}}</li>
            <li>• Tên: {{full_name}}</li>
            <li>• Ngày đăng ký: {{registration_date}}</li>
        </ul>
    </div>

    <p>
        Nếu bạn gặp khó khăn trong việc kích hoạt tài khoản, vui lòng liên hệ với chúng tôi.
    </p>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Đội ngũ hỗ trợ</div>
        <div class="signature-line"><strong>{{company_name}}</strong></div>
    </div>

    <div class="footer">
        <div>Email: {{support_email}} | Website: {{company_website}}</div>
    </div>
</body>
</html>`;

    case "TEMPLATE_PASSWORD_RESET":
      return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Đặt lại mật khẩu</title>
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
        .reset-link {
            background-color: #ff9800;
            color: white;
            padding: 15px;
            text-align: center;
            border-radius: 5px;
            margin: 20px 0;
        }
        .reset-link a {
            color: white;
            text-decoration: none;
            font-weight: bold;
        }
        .instructions {
            background-color: #f9f9f9;
            border: 1px solid #ddd;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .security-note {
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
        <div class="title">Yêu cầu đặt lại mật khẩu</div>
        <div class="divider"></div>
    </div>

    <p><strong>Xin chào {{full_name}},</strong></p>

    <p>
        Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.
    </p>

    <p>
        Để đặt lại mật khẩu, vui lòng nhấp vào liên kết bên dưới:
    </p>

    <div class="reset-link">
        <a href="{{reset_url}}">🔗 ĐẶT LẠI MẬT KHẨU</a>
    </div>

    <div class="security-note">
        <p><strong>Lưu ý bảo mật:</strong></p>
        <p>Liên kết này sẽ hết hạn sau 24 giờ vì lý do bảo mật.</p>
        <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
    </div>

    <div class="instructions">
        <p><strong>HƯỚNG DẪN:</strong></p>
        <ol>
            <li>Nhấp vào liên kết trên</li>
            <li>Nhập mật khẩu mới</li>
            <li>Xác nhận mật khẩu mới</li>
            <li>Hoàn tất</li>
        </ol>
    </div>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Đội ngũ hỗ trợ</div>
        <div class="signature-line"><strong>{{company_name}}</strong></div>
    </div>

    <div class="footer">
        <div>Email: {{support_email}} | Website: {{company_website}}</div>
    </div>
</body>
</html>`;

    case "TEMPLATE_FORGOT_PASSWORD":
      return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Khôi phục mật khẩu</title>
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
        .recovery-link {
            background-color: #e91e63;
            color: white;
            padding: 15px;
            text-align: center;
            border-radius: 5px;
            margin: 20px 0;
        }
        .recovery-link a {
            color: white;
            text-decoration: none;
            font-weight: bold;
        }
        .steps {
            background-color: #f9f9f9;
            border: 1px solid #ddd;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .security-notes {
            background-color: #ffebee;
            border: 1px solid #f44336;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .time-limit {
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
        <div class="title">Khôi phục mật khẩu</div>
        <div class="divider"></div>
    </div>

    <p><strong>Xin chào {{full_name}},</strong></p>

    <p>
        Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản của bạn.
    </p>

    <p>
        Để tạo mật khẩu mới, vui lòng nhấp vào liên kết bên dưới:
    </p>

    <div class="recovery-link">
        <a href="{{recovery_url}}">🔗 TẠO MẬT KHẨU MỚI</a>
    </div>

    <div class="time-limit">
        <p><strong>⏰ Thời hạn:</strong></p>
        <p>Liên kết này chỉ có hiệu lực trong 1 giờ.</p>
    </div>

    <div class="steps">
        <p><strong>BƯỚC THỰC HIỆN:</strong></p>
        <ol>
            <li>Nhấp vào liên kết khôi phục</li>
            <li>Nhập mật khẩu mới (tối thiểu 8 ký tự)</li>
            <li>Xác nhận mật khẩu</li>
            <li>Đăng nhập với mật khẩu mới</li>
        </ol>
    </div>

    <div class="security-notes">
        <p><strong>LƯU Ý BẢO MẬT:</strong></p>
        <ul>
            <li>• Không chia sẻ liên kết này với ai khác</li>
            <li>• Nếu không phải bạn yêu cầu, vui lòng bỏ qua email này</li>
            <li>• Liên hệ ngay nếu nghi ngờ tài khoản bị xâm phạm</li>
        </ul>
    </div>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Đội ngũ bảo mật</div>
        <div class="signature-line"><strong>{{company_name}}</strong></div>
    </div>

    <div class="footer">
        <div>Hotline: {{support_phone}} | Email: {{support_email}}</div>
    </div>
</body>
</html>`;

    default:
      return "";
  }
};

// Get subject templates
export const getEmailSubjectTemplate = (templateCode: string): string => {
  switch (templateCode) {
    case "TEMPLATE_INTERVIEW_INVITATION":
      return "THƯ MỜI PHỎNG VẤN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín";
    case "TEMPLATE_JOB_OFFER":
      return "THƯ MỜI NHẬN VIỆC - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín";
    case "TEMPLATE_POLITE_REJECTION":
      return "THÔNG BÁO KẾT QUẢ ỨNG TUYỂN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín";
    case "TEMPLATE_USER_ACTIVATION":
      return "Chào mừng {{full_name}} - Kích hoạt tài khoản";
    case "TEMPLATE_PASSWORD_RESET":
      return "Yêu cầu đặt lại mật khẩu - {{full_name}}";
    case "TEMPLATE_FORGOT_PASSWORD":
      return "Hướng dẫn khôi phục mật khẩu - {{full_name}}";
    default:
      return "";
  }
};

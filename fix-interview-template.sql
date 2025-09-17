-- Fix corrupted TEMPLATE_INTERVIEW_INVITATION in database
-- The template was truncated and corrupted, causing emails to be cut short

UPDATE public.email_templates
SET
  subject = 'THƯ MỜI PHỎNG VẤN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  htmlContent = '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời phỏng vấn</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; text-transform: uppercase; margin-bottom: 10px; color: #000; }
        .divider { border-top: 2px solid #000; margin: 20px 0; }
        .company-name { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 20px; }
        .position-highlight { background-color: #e3f2fd; padding: 10px; border: 2px solid #2196f3; text-align: center; font-weight: bold; font-size: 18px; margin: 20px 0; }
        .section-title { font-weight: bold; font-size: 16px; margin: 25px 0 15px 0; color: #000; }
        .info-item { margin: 8px 0; padding-left: 20px; }
        .info-item strong { color: #000; }
        .signature { margin-top: 30px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời phỏng vấn</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">{{companyName}}</div>

    <div class="salutation">
        Kính gửi: {{candidateTitle}} {{candidateName}},
    </div>

    <p>Bộ phận Hành chính – Nhân sự {{companyName}} xin gửi lời chúc mừng đến {{candidateName}} đã được chọn để tham gia phỏng vấn cho vị trí công việc.</p>

    <div class="position-highlight">>>> {{position}} <<<</div>

    <div class="section-title">CHI TIẾT PHỎNG VẤN:</div>
    <div class="divider"></div>

    <div class="info-item"><strong>• Thời gian:</strong> {{interviewTime}}, {{interviewDate}}</div>
    <div class="info-item"><strong>• Địa điểm:</strong> {{interviewLocation}}</div>
    <div class="info-item"><strong>• Người phỏng vấn:</strong> {{interviewer}}</div>
    <div class="info-item"><strong>• Liên hệ:</strong> {{contactPerson}} – {{contactPhone}}</div>

    <p>Chúng tôi rất mong được gặp {{candidateName}} và hy vọng buổi phỏng vấn sẽ diễn ra tốt đẹp.</p>

    <div class="signature">
        <div>Trân trọng,</div>
        <div>Bộ phận Hành chính – Nhân sự</div>
        <div><strong>{{companyName}}</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với {{companyName}}!</strong></div>
        <div>Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}</div>
    </div>
</body>
</html>',
  textContent = 'THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
CÔNG TY TNHH KIÊN THÀNH TÍN

Thân gửi {{candidateTitle}} {{candidateName}},

Công ty TNHH KIÊN THÀNH TÍN trân trọng gửi lời chào đến {{candidateTitle}}.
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

CHÚC {{candidateTitle}} MỘT BUỔI PHỎNG VẤN SUÔN SẺ VÀ THÀNH CÔNG!

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Chúng tôi rất mong được gặp bạn!
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}',
  textContent = 'THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
CÔNG TY TNHH KIÊN THÀNH TÍN

Thân gửi {{candidateTitle}} {{candidateName}},

Công ty TNHH KIÊN THÀNH TÍN trân trọng gửi lời chào đến {{candidateTitle}}.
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

CHÚC {{candidateTitle}} MỘT BUỔI PHỎNG VẤN SUÔN SẺ VÀ THÀNH CÔNG!

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Chúng tôi rất mong được gặp bạn!
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- Verify the fix
SELECT template_code, LENGTH(htmlContent) as html_length, LENGTH(textContent) as text_length,
       SUBSTRING(htmlContent, 1, 100) as html_preview,
       SUBSTRING(textContent, 1, 100) as text_preview
FROM public.email_templates
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';
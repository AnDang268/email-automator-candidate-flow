-- Migration: Update interview email templates to include Interviewer Dashboard link
-- This adds {{myInterviewsLink}} to the template variables for better UX

-- Update TEMPLATE_INTERVIEWER_ASSIGNMENT to include dashboard link
UPDATE email_templates
SET
  template_text = 'Kính gửi {{interviewerTitle}} {{interviewerName}},

Phòng Nhân sự xin thông báo đến Anh/Chị về lịch phỏng vấn ứng viên:

══════════════════════════════════════════
📋 THÔNG TIN PHỎNG VẤN
══════════════════════════════════════════

👤 Ứng viên: {{candidateName}}
📧 Email: {{candidateEmail}}
📱 Điện thoại: {{candidatePhone}}
💼 Vị trí: {{position}}

🎯 Vòng phỏng vấn: {{interviewRound}}
📅 Ngày phỏng vấn: {{interviewDate}}
🕐 Thời gian: {{interviewTime}}
⏱️ Thời lượng: {{duration}} phút
📍 Địa điểm: {{interviewLocation}}
{{meetingLink}}
{{notes}}

══════════════════════════════════════════
🔗 LIÊN KẾT QUAN TRỌNG
══════════════════════════════════════════

📂 Hồ sơ ứng viên: {{candidateProfileLink}}
📝 Trang phỏng vấn của bạn: {{myInterviewsLink}}

Sau khi phỏng vấn, vui lòng truy cập trang "Phỏng vấn của tôi" để đánh giá ứng viên.

══════════════════════════════════════════
📞 LIÊN HỆ HỖ TRỢ
══════════════════════════════════════════

Nếu cần hỗ trợ, vui lòng liên hệ:
• {{hrContactPerson}}
• Điện thoại: {{hrContactPhone}}
• Email: {{hrContactEmail}}

Trân trọng,
Phòng Nhân sự',

  template_html = '<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #2563eb; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f8fafc; padding: 20px; border: 1px solid #e2e8f0; }
    .info-box { background: white; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #2563eb; }
    .link-box { background: #fef3c7; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #f59e0b; }
    .highlight { color: #2563eb; font-weight: bold; }
    .cta-button { background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px 0; font-weight: bold; }
    .footer { background: #f1f5f9; padding: 15px; border-radius: 0 0 8px 8px; font-size: 14px; color: #64748b; }
    ul { list-style-type: none; padding: 0; }
    li { padding: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin: 0;">📋 Thông Báo Lịch Phỏng Vấn</h2>
    </div>
    <div class="content">
      <p>Kính gửi <strong>{{interviewerTitle}} {{interviewerName}}</strong>,</p>

      <p>Phòng Nhân sự xin thông báo đến Anh/Chị về lịch phỏng vấn ứng viên:</p>

      <div class="info-box">
        <h3 style="margin-top: 0; color: #2563eb;">👤 Thông Tin Ứng Viên</h3>
        <ul>
          <li><strong>Họ tên:</strong> <span class="highlight">{{candidateName}}</span></li>
          <li><strong>Email:</strong> {{candidateEmail}}</li>
          <li><strong>Điện thoại:</strong> {{candidatePhone}}</li>
          <li><strong>Vị trí ứng tuyển:</strong> {{position}}</li>
        </ul>
      </div>

      <div class="info-box">
        <h3 style="margin-top: 0; color: #2563eb;">📅 Chi Tiết Phỏng Vấn</h3>
        <ul>
          <li><strong>🎯 Vòng:</strong> <span class="highlight">{{interviewRound}}</span></li>
          <li><strong>📅 Ngày:</strong> {{interviewDate}}</li>
          <li><strong>🕐 Giờ:</strong> {{interviewTime}}</li>
          <li><strong>⏱️ Thời lượng:</strong> {{duration}} phút</li>
          <li><strong>📍 Địa điểm:</strong> {{interviewLocation}}</li>
          {{meetingLink}}
        </ul>
      </div>

      <div class="link-box">
        <h3 style="margin-top: 0; color: #f59e0b;">🔗 Liên Kết Quan Trọng</h3>
        <ul>
          <li>📂 <a href="{{candidateProfileLink}}" style="color: #2563eb;">Xem hồ sơ ứng viên</a></li>
          <li>📝 <a href="{{myInterviewsLink}}" style="color: #2563eb; font-weight: bold;">Trang phỏng vấn của bạn</a></li>
        </ul>
        <p style="margin-bottom: 0; font-size: 14px; color: #92400e;">
          <strong>📌 Lưu ý:</strong> Sau khi phỏng vấn, vui lòng truy cập trang "Phỏng vấn của tôi" để đánh giá ứng viên.
        </p>
      </div>

      <a href="{{myInterviewsLink}}" class="cta-button">
        👉 Xem danh sách phỏng vấn của tôi
      </a>

      {{notes}}
    </div>
    <div class="footer">
      <p><strong>📞 Liên hệ hỗ trợ:</strong></p>
      <ul>
        <li>• {{hrContactPerson}}</li>
        <li>• Điện thoại: {{hrContactPhone}}</li>
        <li>• Email: {{hrContactEmail}}</li>
      </ul>
      <p style="margin-bottom: 0;">Trân trọng,<br>Phòng Nhân sự</p>
    </div>
  </div>
</body>
</html>',

  variables = ARRAY['interviewerName', 'interviewerTitle', 'candidateProfileLink', 'evaluationFormLink', 'myInterviewsLink',
                    'candidateName', 'candidateEmail', 'candidatePhone', 'position', 'interviewRound',
                    'interviewDate', 'interviewTime', 'duration', 'interviewLocation', 'meetingLink',
                    'hrContactPerson', 'hrContactPhone', 'hrContactEmail', 'notes']::TEXT[],
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT';

-- Update TEMPLATE_INTERVIEWER_REMINDER to include dashboard link
UPDATE email_templates
SET
  template_text = 'Kính gửi {{interviewerTitle}} {{interviewerName}},

Đây là lời nhắc nhở về buổi phỏng vấn sắp diễn ra trong 24 giờ tới:

══════════════════════════════════════════
⏰ NHẮC NHỞ PHỎNG VẤN
══════════════════════════════════════════

👤 Ứng viên: {{candidateName}}
💼 Vị trí: {{position}}
🎯 Vòng: {{interviewRound}}

📅 Ngày: {{interviewDate}}
🕐 Giờ: {{interviewTime}}
⏱️ Thời lượng: {{duration}} phút
📍 Địa điểm: {{interviewLocation}}
{{meetingLink}}

══════════════════════════════════════════
✅ CHECKLIST CHUẨN BỊ
══════════════════════════════════════════

✓ Xem hồ sơ ứng viên: {{candidateProfileLink}}
✓ Trang phỏng vấn của bạn: {{myInterviewsLink}}
✓ Chuẩn bị câu hỏi phỏng vấn
✓ Kiểm tra phòng họp/link meeting

Sau khi phỏng vấn, vui lòng vào trang "Phỏng vấn của tôi" để đánh giá ứng viên.

Trân trọng,
Phòng Nhân sự',

  template_html = '<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #f59e0b; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #fefce8; padding: 20px; border: 1px solid #fde047; }
    .info-box { background: white; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #f59e0b; }
    .highlight { color: #d97706; font-weight: bold; }
    .cta-button { background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px 0; font-weight: bold; }
    .checklist { background: #ecfdf5; padding: 15px; border-radius: 8px; margin: 15px 0; }
    .footer { background: #f1f5f9; padding: 15px; border-radius: 0 0 8px 8px; font-size: 14px; color: #64748b; }
    ul { list-style-type: none; padding: 0; }
    li { padding: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin: 0;">⏰ Nhắc Nhở: Phỏng Vấn Trong 24 Giờ Tới</h2>
    </div>
    <div class="content">
      <p>Kính gửi <strong>{{interviewerTitle}} {{interviewerName}}</strong>,</p>

      <p>Đây là lời nhắc nhở về buổi phỏng vấn sắp diễn ra:</p>

      <div class="info-box">
        <h3 style="margin-top: 0; color: #d97706;">📅 Thông Tin Phỏng Vấn</h3>
        <ul>
          <li><strong>👤 Ứng viên:</strong> <span class="highlight">{{candidateName}}</span></li>
          <li><strong>💼 Vị trí:</strong> {{position}}</li>
          <li><strong>🎯 Vòng:</strong> {{interviewRound}}</li>
          <li><strong>📅 Ngày:</strong> {{interviewDate}}</li>
          <li><strong>🕐 Giờ:</strong> {{interviewTime}}</li>
          <li><strong>⏱️ Thời lượng:</strong> {{duration}} phút</li>
          <li><strong>📍 Địa điểm:</strong> {{interviewLocation}}</li>
          {{meetingLink}}
        </ul>
      </div>

      <div class="checklist">
        <h3 style="margin-top: 0; color: #059669;">✅ Checklist Chuẩn Bị</h3>
        <ul>
          <li>✓ <a href="{{candidateProfileLink}}" style="color: #2563eb;">Xem hồ sơ ứng viên</a></li>
          <li>✓ <a href="{{myInterviewsLink}}" style="color: #2563eb; font-weight: bold;">Trang phỏng vấn của bạn</a></li>
          <li>✓ Chuẩn bị câu hỏi phỏng vấn</li>
          <li>✓ Kiểm tra phòng họp/link meeting</li>
        </ul>
      </div>

      <a href="{{myInterviewsLink}}" class="cta-button">
        👉 Xem chi tiết phỏng vấn của tôi
      </a>

      <p style="font-size: 14px; color: #92400e; background: #fef3c7; padding: 10px; border-radius: 6px;">
        <strong>📌 Lưu ý:</strong> Sau khi phỏng vấn, vui lòng vào trang "Phỏng vấn của tôi" để đánh giá ứng viên ngay.
      </p>
    </div>
    <div class="footer">
      <p style="margin-bottom: 0;">Trân trọng,<br>Phòng Nhân sự</p>
    </div>
  </div>
</body>
</html>',

  variables = ARRAY['interviewerName', 'interviewerTitle', 'candidateName', 'position', 'interviewRound',
                    'interviewDate', 'interviewTime', 'duration', 'interviewLocation', 'meetingLink',
                    'candidateProfileLink', 'evaluationFormLink', 'myInterviewsLink']::TEXT[],
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_INTERVIEWER_REMINDER';

-- Log the update
DO $$
BEGIN
  RAISE NOTICE '✅ Updated email templates with myInterviewsLink variable:';
  RAISE NOTICE '   - TEMPLATE_INTERVIEWER_ASSIGNMENT: Added dashboard link for evaluation';
  RAISE NOTICE '   - TEMPLATE_INTERVIEWER_REMINDER: Added dashboard link in checklist';
END $$;

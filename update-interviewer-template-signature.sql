-- Script: Sửa chữ ký email gửi cho interviewer - dùng thông tin người gửi thay vì Phòng Nhân sự chung
-- Issue: Email gửi cho interviewer có chữ ký cố định "Phòng Nhân sự", không có thông tin người gửi cá nhân
-- Fix: Thay chữ ký bằng biến {{senderName}}, {{senderEmail}}, {{senderPhone}}

UPDATE email_templates
SET
    -- UPDATE HTML htmlContent
    "htmlContent" = REPLACE(
        "htmlContent",
        -- TÌM chữ ký cũ (hardcoded):
        '<div style="font-size: 12px; color: #6b7280;">
      <p style="margin: 5px 0;"><strong>Phòng Nhân sự</strong></p>
      <p style="margin: 5px 0;">Bộ phận Hành chính – Nhân sự</p>
      <p style="margin: 5px 0;">CÔNG TY TNHH KIÊN THÀNH TÍN</p>
      <p style="margin: 5px 0;">Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349</p>
      <p style="margin: 5px 0;">Website: www.kienthanhtin.com</p>
    </div>',

        -- THAY BẰNG chữ ký động (dùng biến):
        '<div style="font-size: 12px; color: #6b7280;">
      <p style="margin: 5px 0;"><strong>Trân trọng,</strong></p>
      <br/>
      <p style="margin: 5px 0;"><strong>{{senderName}}</strong></p>
      <p style="margin: 5px 0;">{{senderTitle}}</p>
      <p style="margin: 5px 0;">📧 {{senderEmail}} | 📞 {{senderPhone}}</p>
      <br/>
      <p style="margin: 5px 0; font-size: 11px; color: #9ca3af;"><strong>Phòng Nhân sự</strong></p>
      <p style="margin: 5px 0; font-size: 11px; color: #9ca3af;">Bộ phận Hành chính – Nhân sự</p>
      <p style="margin: 5px 0; font-size: 11px; color: #9ca3af;"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></p>
      <p style="margin: 5px 0; font-size: 11px; color: #9ca3af;">Website: www.kienthanhtin.com</p>
    </div>'
    ),

    -- UPDATE text textContent
    "textContent" = REPLACE(
        "textContent",
        -- TÌM chữ ký cũ:
        '---
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com
Điện thoại: 0919 534 349
Website: www.kienthanhtin.com',

        -- THAY BẰNG chữ ký động:
        'Trân trọng,

{{senderName}}
{{senderTitle}}
📧 {{senderEmail}} | 📞 {{senderPhone}}

---
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN
Website: www.kienthanhtin.com'
    ),

    updated_at = NOW()

WHERE code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEWER_NOTIFICATION', 'TEMPLATE_INTERVIEWER_REMINDER');

-- Kiểm tra kết quả
SELECT
    '✅ CẬP NHẬT THÀNH CÔNG' as status,
    code,
    name,
    CASE
        WHEN "htmlContent" LIKE '%{{senderName}}%' THEN '✅'
        ELSE '❌'
    END as has_sender_name,
    CASE
        WHEN "htmlContent" LIKE '%{{senderEmail}}%' THEN '✅'
        ELSE '❌'
    END as has_sender_email,
    CASE
        WHEN "htmlContent" LIKE '%{{senderPhone}}%' THEN '✅'
        ELSE '❌'
    END as has_sender_phone,
    updated_at
FROM email_templates
WHERE code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEWER_NOTIFICATION', 'TEMPLATE_INTERVIEWER_REMINDER');

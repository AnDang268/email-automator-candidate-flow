-- Script: Sửa chữ ký email gửi cho interviewer - dùng thông tin người gửi thay vì Phòng Nhân sự chung
-- Issue: Email gửi cho interviewer có chữ ký cố định "Phòng Nhân sự", không có thông tin người gửi cá nhân
-- Fix: Thay chữ ký bằng biến {{senderName}}, {{senderEmail}}, {{senderPhone}}

UPDATE email_templates
SET
    -- UPDATE HTML body_template
    body_template = REPLACE(
        body_template,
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

    -- UPDATE text_template
    text_template = REPLACE(
        text_template,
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

    -- Thêm sender variables vào template_variables nếu chưa có
    template_variables =
        CASE
            WHEN template_variables::text NOT LIKE '%senderName%' THEN
                template_variables ||
                '[
                    {"key": "senderName", "label": "Tên người gửi", "required": true, "type": "text", "defaultValue": "Phòng Nhân sự"},
                    {"key": "senderEmail", "label": "Email người gửi", "required": true, "type": "email", "defaultValue": "nhansu@kienthanhtin.com"},
                    {"key": "senderPhone", "label": "SĐT người gửi", "required": true, "type": "text", "defaultValue": "0919 534 349"},
                    {"key": "senderTitle", "label": "Chức danh người gửi", "required": false, "type": "text", "defaultValue": "Nhân viên Nhân sự"}
                ]'::jsonb
            ELSE
                template_variables
        END,

    updated_at = NOW()

WHERE template_code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEWER_NOTIFICATION', 'TEMPLATE_INTERVIEWER_REMINDER');

-- Kiểm tra kết quả
SELECT
    '✅ CẬP NHẬT THÀNH CÔNG' as status,
    template_code,
    template_name,
    CASE
        WHEN body_template LIKE '%{{senderName}}%' THEN '✅'
        ELSE '❌'
    END as has_sender_name,
    CASE
        WHEN body_template LIKE '%{{senderEmail}}%' THEN '✅'
        ELSE '❌'
    END as has_sender_email,
    CASE
        WHEN body_template LIKE '%{{senderPhone}}%' THEN '✅'
        ELSE '❌'
    END as has_sender_phone,
    CASE
        WHEN body_template NOT LIKE '%nhansu@kienthanhtin.com%'
             OR body_template LIKE '%{{senderEmail}}%' THEN '✅ Không còn email cố định'
        ELSE '⚠️ Còn email cố định'
    END as no_hardcoded_email,
    updated_at
FROM email_templates
WHERE template_code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEWER_NOTIFICATION', 'TEMPLATE_INTERVIEWER_REMINDER');

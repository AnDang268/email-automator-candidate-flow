-- Script: Update template activation với chữ ký System Administrator
-- Purpose: Email kích hoạt tài khoản dùng thông tin System Admin từ config

UPDATE email_templates
SET
    -- UPDATE HTML body_template_html
    body_template_html = REPLACE(
        body_template_html,
        -- TÌM footer cũ:
        '<div class="footer">
            <p><strong>{{companyName}}</strong></p>
            <p>Email: {{supportEmail}} | Điện thoại: {{supportPhone}}</p>
            <p>{{companyAddress}}</p>
        </div>',

        -- THAY BẰNG chữ ký System Admin động:
        '<div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
            <p style="margin: 5px 0;"><strong>Trân trọng,</strong></p>
            <br/>
            <p style="margin: 5px 0;"><strong>{{senderName}}</strong></p>
            <p style="margin: 5px 0; color: #6b7280;">{{senderTitle}}</p>
            <p style="margin: 5px 0; color: #6b7280;">📧 {{supportEmail}} | 📞 {{supportPhone}}</p>
        </div>

        <div class="footer">
            <p><strong>{{companyName}}</strong></p>
            <p>{{companyAddress}}</p>
        </div>'
    ),

    -- UPDATE text body_template_text
    body_template_text = REPLACE(
        body_template_text,
        -- TÌM footer cũ:
        'LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
{{companyName}}
Email: {{supportEmail}} | Điện thoại: {{supportPhone}}
Địa chỉ: {{companyAddress}}',

        -- THAY BẰNG chữ ký System Admin:
        'Trân trọng,

{{senderName}}
{{senderTitle}}
📧 {{supportEmail}} | 📞 {{supportPhone}}

════════════════════════════════════════════════════════════════════════════════
{{companyName}}
Địa chỉ: {{companyAddress}}'
    ),

    updated_at = NOW()

WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- Kiểm tra kết quả
SELECT
    '✅ CẬP NHẬT THÀNH CÔNG' as status,
    template_code,
    template_name,
    CASE
        WHEN body_template_html LIKE '%{{senderName}}%' THEN '✅ Có biến senderName'
        ELSE '❌ Thiếu senderName'
    END as has_sender_name,
    CASE
        WHEN body_template_html LIKE '%{{senderTitle}}%' THEN '✅ Có biến senderTitle'
        ELSE '❌ Thiếu senderTitle'
    END as has_sender_title,
    CASE
        WHEN body_template_html LIKE '%Trân trọng%' THEN '✅ Có chữ ký'
        ELSE '❌ Thiếu chữ ký'
    END as has_signature,
    updated_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

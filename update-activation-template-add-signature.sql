-- Script: Thêm chữ ký Phòng Nhân sự vào email activation template
-- Issue: Email kích hoạt không có chữ ký người gửi, chỉ có footer công ty
-- Fix: Thêm chữ ký "Phòng Nhân sự" (giống format email nội bộ khác)

UPDATE email_templates
SET
    body_template = REPLACE(
        body_template,
        -- TÌM (footer cũ không có chữ ký):
        '<div class="footer">
            <p><strong>{{companyName}}</strong></p>
            <p>Email: {{supportEmail}} | Điện thoại: {{supportPhone}}</p>
            <p>{{companyAddress}}</p>
        </div>',

        -- THAY BẰNG (có chữ ký Phòng Nhân sự):
        '<div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
            <p style="margin: 5px 0;"><strong>Trân trọng,</strong></p>
            <br/>
            <p style="margin: 5px 0; font-size: 12px;"><strong>Phòng Nhân sự</strong></p>
            <p style="margin: 5px 0; font-size: 12px; color: #6b7280;">Bộ phận Hành chính – Nhân sự</p>
            <p style="margin: 5px 0; font-size: 12px; color: #6b7280;"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></p>
            <p style="margin: 5px 0; font-size: 12px; color: #6b7280;">Điện thoại: 0919 534 349</p>
            <p style="margin: 5px 0; font-size: 12px; color: #6b7280;">Email: nhansu@kienthanhtin.com</p>
            <p style="margin: 5px 0; font-size: 12px; color: #6b7280;">{{companyAddress}}</p>
        </div>'
    ),

    -- UPDATE text version cũng có chữ ký
    text_template = REPLACE(
        text_template,
        -- TÌM (footer cũ):
        'LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
{{companyName}}
Email: {{supportEmail}} | Điện thoại: {{supportPhone}}
Địa chỉ: {{companyAddress}}',

        -- THAY BẰNG (có chữ ký):
        'Trân trọng,

---
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN
Điện thoại: 0919 534 349
Email: nhansu@kienthanhtin.com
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
        WHEN body_template LIKE '%Trân trọng%' THEN '✅'
        ELSE '❌'
    END as has_signature,
    CASE
        WHEN body_template LIKE '%Phòng Nhân sự%' THEN '✅'
        ELSE '❌'
    END as has_hr_dept,
    CASE
        WHEN body_template LIKE '%0919 534 349%' THEN '✅'
        ELSE '❌'
    END as has_correct_phone,
    updated_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

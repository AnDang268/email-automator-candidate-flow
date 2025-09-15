-- Add email template for PENDING status - acknowledgment email
-- This template will be used when candidate status is PENDING (initial application received)

INSERT INTO public.email_templates (name, code, subject, htmlContent, textContent, variables, category, isActive)
SELECT * FROM (VALUES
(
    'Xác nhận nhận hồ sơ ứng tuyển',
    'TEMPLATE_APPLICATION_RECEIVED',
    'Xác nhận nhận hồ sơ ứng tuyển - {{candidateName}} | {{position}} - {{companyName}}',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Xác nhận nhận hồ sơ ứng tuyển</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; text-transform: uppercase; margin-bottom: 10px; color: #000; }
        .divider { border-top: 2px solid #000; margin: 20px 0; }
        .company-name { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 20px; }
        .position-highlight { background-color: #e8f5e8; padding: 10px; border: 2px solid #4caf50; text-align: center; font-weight: bold; font-size: 18px; margin: 20px 0; }
        .acknowledgment { background-color: #e3f2fd; border: 1px solid #2196f3; padding: 15px; margin: 20px 0; text-align: center; font-weight: bold; color: #1565c0; }
        .next-steps { background-color: #fff3e0; border: 1px solid #ff9800; padding: 15px; margin: 20px 0; }
        .signature { margin-top: 30px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Xác nhận nhận hồ sơ ứng tuyển</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">{{companyName}}</div>

    <div class="salutation">
        Kính gửi: {{candidateTitle}} {{candidateName}},
    </div>

    <p>Bộ phận Hành chính – Nhân sự {{companyName}} xin chân thành cảm ơn {{candidateTitle}} đã quan tâm và gửi hồ sơ ứng tuyển cho vị trí:</p>

    <div class="position-highlight">>>> {{position}} <<<</div>

    <div class="acknowledgment">CHÚNG TÔI ĐÃ NHẬN ĐƯỢC HỒ SƠ CỦA {{candidateTitle}} {{candidateName}}</div>

    <div class="next-steps">
        <strong>CÁC BƯỚC TIẾP THEO:</strong><br>
        • Bộ phận HR sẽ xem xét hồ sơ của {{candidateTitle}} trong vòng 3-5 ngày làm việc<br>
        • Nếu hồ sơ phù hợp, chúng tôi sẽ liên hệ để sắp xếp buổi phỏng vấn<br>
        • {{candidateTitle}} có thể theo dõi tình trạng hồ sơ qua email này
    </div>

    <p>Chúng tôi đánh giá cao sự quan tâm của {{candidateTitle}} đến {{companyName}} và mong được cơ hội tìm hiểu thêm về {{candidateTitle}}.</p>

    <div class="signature">
        <div>Trân trọng,</div>
        <div>Bộ phận Hành chính – Nhân sự</div>
        <div><strong>{{companyName}}</strong></div>
    </div>

    <div class="footer">
        <div><strong>Cảm ơn bạn đã quan tâm đến {{companyName}}!</strong></div>
        <div>Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}</div>
    </div>
</body>
</html>',
    'XÁC NHẬN NHẬN HỒ SƠ ỨNG TUYỂN
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự {{companyName}} xin chân thành cảm ơn {{candidateTitle}} đã quan tâm và gửi hồ sơ ứng tuyển cho vị trí:

>>> {{position}} <<<

CHÚNG TÔI ĐÃ NHẬN ĐƯỢC HỒ SƠ CỦA {{candidateTitle}} {{candidateName}}

CÁC BƯỚC TIẾP THEO:
════════════════════════════════════════════════════════════════════════════════
• Bộ phận HR sẽ xem xét hồ sơ của {{candidateTitle}} trong vòng 3-5 ngày làm việc
• Nếu hồ sơ phù hợp, chúng tôi sẽ liên hệ để sắp xếp buổi phỏng vấn
• {{candidateTitle}} có thể theo dõi tình trạng hồ sơ qua email này

Chúng tôi đánh giá cao sự quan tâm của {{candidateTitle}} đến {{companyName}} và mong được cơ hội tìm hiểu thêm về {{candidateTitle}}.

Trân trọng,
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}',
    '[
        {"key": "candidateName", "label": "Tên ứng viên", "required": true, "type": "text"},
        {"key": "candidateTitle", "label": "Xưng hô (Anh/Chị)", "required": true, "type": "text", "defaultValue": "Anh/Chị"},
        {"key": "position", "label": "Vị trí ứng tuyển", "required": true, "type": "text"},
        {"key": "contactPerson", "label": "Người liên hệ", "required": false, "type": "text"},
        {"key": "contactPhone", "label": "Số điện thoại liên hệ", "required": false, "type": "text"},
        {"key": "companyName", "label": "Tên công ty", "required": true, "type": "text", "defaultValue": "CÔNG TY TNHH KIÊN THÀNH TÍN"},
        {"key": "companyEmail", "label": "Email công ty", "required": false, "type": "email"},
        {"key": "companyWebsite", "label": "Website công ty", "required": false, "type": "url"}
    ]',
    'recruitment',
    true
)
) AS new_template(name, code, subject, htmlContent, textContent, variables, category, isActive)
WHERE NOT EXISTS (
    SELECT 1 FROM public.email_templates
    WHERE code = 'TEMPLATE_APPLICATION_RECEIVED'
);

-- Add comment for the new template
COMMENT ON TABLE public.email_templates IS 'Email templates including PENDING status acknowledgment template';
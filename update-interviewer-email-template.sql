-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- UPDATE TEMPLATE PHÂN CÔNG PHỎNG VẤN - KHÔNG HARDCODE
-- Template Code: TEMPLATE_INTERVIEWER_ASSIGNMENT
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

UPDATE email_templates
SET
    subject_template = 'Phân công phỏng vấn: {{candidateName}} - {{position}}',

    -- HTML VERSION - Responsive, đẹp, dùng biến động
    body_template_html = '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0;">
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">

    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 100%;">

                    <!-- HEADER -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); padding: 40px 30px; text-align: center;">
                            <h1 style="color: white; margin: 0; font-size: 26px; font-weight: bold;">📋 PHÂN CÔNG PHỎNG VẤN</h1>
                        </td>
                    </tr>

                    <!-- BODY CONTENT -->
                    <tr>
                        <td style="padding: 40px 30px;">

                            <p style="font-size: 16px; line-height: 1.8; color: #333; margin: 0 0 20px 0;">
                                Kính gửi: <strong style="color: #2563eb;">{{interviewerName}}</strong>,
                            </p>

                            <p style="font-size: 15px; line-height: 1.8; color: #555; margin: 0 0 30px 0;">
                                Phòng Nhân sự trân trọng thông báo bạn được phân công phỏng vấn ứng viên cho vị trí <strong>{{position}}</strong>.
                            </p>

                            <!-- SECTION THÔNG TIN ỨNG VIÊN -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; border-radius: 8px; margin: 25px 0;">
                                <tr>
                                    <td style="padding: 25px;">
                                        <h3 style="color: #2563eb; margin-top: 0; font-size: 18px; margin-bottom: 15px;">📋 THÔNG TIN ỨNG VIÊN</h3>
                                        <table width="100%" cellpadding="5" cellspacing="0">
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Họ tên:</td>
                                                <td style="color: #333; font-size: 14px; font-weight: bold; padding: 8px 0;">{{candidateName}}</td>
                                            </tr>
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Vị trí ứng tuyển:</td>
                                                <td style="color: #333; font-size: 14px; padding: 8px 0;">{{position}}</td>
                                            </tr>
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Email:</td>
                                                <td style="color: #333; font-size: 14px; padding: 8px 0;">{{candidateEmail}}</td>
                                            </tr>
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Điện thoại:</td>
                                                <td style="color: #333; font-size: 14px; padding: 8px 0;">{{candidatePhone}}</td>
                                            </tr>
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Vòng phỏng vấn:</td>
                                                <td style="color: #333; font-size: 14px; font-weight: bold; padding: 8px 0;">{{interviewRound}}</td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- SECTION LỊCH PHỎNG VẤN -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #eff6ff; border-radius: 8px; margin: 25px 0;">
                                <tr>
                                    <td style="padding: 25px;">
                                        <h3 style="color: #2563eb; margin-top: 0; font-size: 18px; margin-bottom: 15px;">📅 LỊCH PHỎNG VẤN</h3>
                                        <table width="100%" cellpadding="5" cellspacing="0">
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Ngày:</td>
                                                <td style="color: #333; font-size: 14px; font-weight: bold; padding: 8px 0;">{{interviewDate}}</td>
                                            </tr>
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Giờ:</td>
                                                <td style="color: #333; font-size: 14px; font-weight: bold; padding: 8px 0;">{{interviewTime}}</td>
                                            </tr>
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Địa điểm:</td>
                                                <td style="color: #333; font-size: 14px; padding: 8px 0;">{{interviewLocation}}</td>
                                            </tr>
                                            <tr>
                                                <td style="color: #666; font-size: 14px; padding: 8px 0;">• Thời lượng:</td>
                                                <td style="color: #333; font-size: 14px; padding: 8px 0;">{{duration}} phút</td>
                                            </tr>
                                        </table>
                                        <div style="margin-top: 15px; padding: 10px; background-color: white; border-radius: 4px;">
                                            <p style="margin: 0; font-size: 13px; color: #666;">
                                                🔗 <a href="{{meetingLink}}" style="color: #2563eb; text-decoration: none; font-weight: bold;">Link Meeting (nếu online)</a>
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            </table>

                            <!-- SECTION TÀI LIỆU THAM KHẢO -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fef3c7; border-radius: 8px; margin: 25px 0;">
                                <tr>
                                    <td style="padding: 25px;">
                                        <h3 style="color: #d97706; margin-top: 0; font-size: 18px; margin-bottom: 15px;">📄 TÀI LIỆU THAM KHẢO</h3>
                                        <table width="100%" cellpadding="8" cellspacing="0">
                                            <tr>
                                                <td>
                                                    <p style="margin: 0; font-size: 14px;">
                                                        • <a href="{{candidateProfileLink}}" style="color: #2563eb; text-decoration: none; font-weight: bold;">Hồ sơ ứng viên</a>
                                                    </p>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td>
                                                    <p style="margin: 0; font-size: 14px;">
                                                        • <a href="{{evaluationFormLink}}" style="color: #2563eb; text-decoration: none; font-weight: bold;">Form đánh giá</a>
                                                    </p>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- SECTION YÊU CẦU -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #dcfce7; border-radius: 8px; margin: 25px 0;">
                                <tr>
                                    <td style="padding: 25px;">
                                        <h3 style="color: #16a34a; margin-top: 0; font-size: 18px; margin-bottom: 15px;">✅ YÊU CẦU</h3>
                                        <ol style="padding-left: 20px; margin: 0; color: #333; font-size: 14px; line-height: 1.8;">
                                            <li>Vui lòng xem hồ sơ ứng viên trước buổi phỏng vấn</li>
                                            <li>Chuẩn bị câu hỏi phù hợp với vị trí và vòng phỏng vấn</li>
                                            <li>Hoàn thành form đánh giá ngay sau buổi phỏng vấn</li>
                                            <li>Nếu cần thay đổi lịch, vui lòng liên hệ HR trước 24 giờ</li>
                                        </ol>
                                    </td>
                                </tr>
                            </table>

                            <!-- GHI CHÚ (nếu có) -->
                            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 4px; border-left: 3px solid #6b7280; margin: 25px 0;">
                                <p style="margin: 0; color: #374151; font-size: 14px; line-height: 1.6;">
                                    <strong>📝 Ghi chú:</strong><br>
                                    {{notes}}
                                </p>
                            </div>

                            <p style="font-size: 15px; color: #555; margin: 30px 0 20px 0;">
                                Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ:<br>
                                <strong>{{hrContactPerson}}</strong> - {{hrContactPhone}} - {{hrContactEmail}}
                            </p>

                            <p style="font-size: 15px; color: #333; margin: 20px 0;">
                                Trân trọng cảm ơn sự hỗ trợ của bạn!
                            </p>

                            <!-- CHỮ KÝ NGƯỜI GỬI (ĐỘNG) -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 40px; padding-top: 25px; border-top: 2px solid #e0e0e0;">
                                <tr>
                                    <td>
                                        <p style="margin: 5px 0; font-size: 15px; color: #333;"><strong>Trân trọng,</strong></p>
                                        <br>
                                        <p style="margin: 5px 0; font-size: 16px; font-weight: bold; color: #2563eb;">{{senderName}}</p>
                                        <p style="margin: 5px 0; color: #6b7280; font-size: 14px;">{{senderTitle}}</p>
                                        <p style="margin: 5px 0; color: #6b7280; font-size: 14px;">
                                            📧 <a href="mailto:{{senderEmail}}" style="color: #2563eb; text-decoration: none;">{{senderEmail}}</a> |
                                            📞 {{senderPhone}}
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <!-- FOOTER CÔNG TY -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #e5e7eb;">
                                <tr>
                                    <td align="center">
                                        <p style="margin: 3px 0; font-weight: bold; font-size: 14px; color: #333;">Phòng Nhân sự</p>
                                        <p style="margin: 3px 0; color: #6b7280; font-size: 13px;">Bộ phận Hành chính – Nhân sự</p>
                                        <p style="margin: 3px 0; font-weight: bold; font-size: 14px; color: #333;">CÔNG TY TNHH KIÊN THÀNH TÍN</p>
                                        <p style="margin: 3px 0; color: #6b7280; font-size: 12px;">Website: www.kienthanhtin.com</p>
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>

</body>
</html>',

    -- TEXT VERSION - Plain text, dùng biến động
    body_template_text = 'PHÂN CÔNG PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════

Kính gửi: {{interviewerName}},

Phòng Nhân sự trân trọng thông báo bạn được phân công phỏng vấn ứng viên cho vị trí {{position}}.

📋 THÔNG TIN ỨNG VIÊN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Họ tên: {{candidateName}}
• Vị trí ứng tuyển: {{position}}
• Email: {{candidateEmail}}
• Điện thoại: {{candidatePhone}}
• Vòng phỏng vấn: {{interviewRound}}

📅 LỊCH PHỎNG VẤN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ngày: {{interviewDate}}
• Giờ: {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Thời lượng: {{duration}} phút

🔗 Link Meeting: {{meetingLink}}

📄 TÀI LIỆU THAM KHẢO:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Hồ sơ ứng viên: {{candidateProfileLink}}
• Form đánh giá: {{evaluationFormLink}}

✅ YÊU CẦU:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. Vui lòng xem hồ sơ ứng viên trước buổi phỏng vấn
2. Chuẩn bị câu hỏi phù hợp với vị trí và vòng phỏng vấn
3. Hoàn thành form đánh giá ngay sau buổi phỏng vấn
4. Nếu cần thay đổi lịch, vui lòng liên hệ HR trước 24 giờ

📝 Ghi chú: {{notes}}

Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ:
{{hrContactPerson}} - {{hrContactPhone}} - {{hrContactEmail}}

Trân trọng cảm ơn sự hỗ trợ của bạn!

════════════════════════════════════════════════════════════════════════════════
Trân trọng,

{{senderName}}
{{senderTitle}}
📧 {{senderEmail}} | 📞 {{senderPhone}}

---
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN
Website: www.kienthanhtin.com',

    updated_at = NOW()

WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT';

-- Verify kết quả
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '✅ ĐÃ UPDATE TEMPLATE_INTERVIEWER_ASSIGNMENT' as status,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    subject_template,
    CASE WHEN body_template_html IS NOT NULL THEN '✅ CÓ (' || LENGTH(body_template_html) || ' chars)' ELSE '❌ KHÔNG' END as has_html,
    CASE WHEN body_template_text IS NOT NULL THEN '✅ CÓ (' || LENGTH(body_template_text) || ' chars)' ELSE '❌ KHÔNG' END as has_text,
    updated_at
FROM email_templates
WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT';

-- Kiểm tra các biến trong template
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔍 KIỂM TRA BIẾN TRONG TEMPLATE' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    'interviewerName' as variable_name,
    CASE WHEN body_template_html LIKE '%{{interviewerName}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END as in_html
FROM email_templates WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT'
UNION ALL
SELECT 'candidateName', CASE WHEN body_template_html LIKE '%{{candidateName}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT'
UNION ALL
SELECT 'position', CASE WHEN body_template_html LIKE '%{{position}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT'
UNION ALL
SELECT 'interviewDate', CASE WHEN body_template_html LIKE '%{{interviewDate}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT'
UNION ALL
SELECT 'senderName', CASE WHEN body_template_html LIKE '%{{senderName}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT'
UNION ALL
SELECT 'senderEmail', CASE WHEN body_template_html LIKE '%{{senderEmail}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT';

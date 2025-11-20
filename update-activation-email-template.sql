-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- UPDATE TEMPLATE KÍCH HOẠT TÀI KHOẢN - KHÔNG HARDCODE
-- Template Code: TEMPLATE_ACCOUNT_ACTIVATION
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

UPDATE email_templates
SET
    subject_template = 'Kích hoạt tài khoản - {{userEmail}} | {{companyName}}',

    -- HTML VERSION - Responsive, đẹp, dùng biến động
    body_template_html = '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">

    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 100%;">

                    <!-- HEADER với gradient -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
                            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">🎉 KÍCH HOẠT TÀI KHOẢN</h1>
                            <p style="color: #f0f0f0; margin: 10px 0 0 0; font-size: 16px;">{{companyName}}</p>
                        </td>
                    </tr>

                    <!-- BODY CONTENT -->
                    <tr>
                        <td style="padding: 40px 30px;">

                            <h2 style="color: #667eea; margin-top: 0; font-size: 22px;">Xin chào {{userName}},</h2>

                            <p style="font-size: 16px; line-height: 1.8; color: #333; margin: 20px 0;">
                                Cảm ơn bạn đã đăng ký tài khoản tại <strong>{{companyName}}</strong>.
                                Để hoàn tất quá trình đăng ký và bắt đầu sử dụng hệ thống, vui lòng kích hoạt tài khoản của bạn.
                            </p>

                            <!-- SECTION KÍCH HOẠT -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8f9fa; border-left: 4px solid #667eea; border-radius: 4px; margin: 30px 0;">
                                <tr>
                                    <td style="padding: 25px;">
                                        <h3 style="color: #667eea; margin-top: 0; font-size: 18px; margin-bottom: 15px;">🔐 KÍCH HOẠT TÀI KHOẢN</h3>
                                        <p style="margin: 15px 0; color: #555; font-size: 15px;">Nhấp vào nút bên dưới để kích hoạt tài khoản:</p>

                                        <!-- BUTTON KÍCH HOẠT -->
                                        <table width="100%" cellpadding="0" cellspacing="0" style="margin: 25px 0;">
                                            <tr>
                                                <td align="center">
                                                    <a href="{{activationLink}}"
                                                       style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                                                              color: white; padding: 15px 40px; text-decoration: none; border-radius: 50px;
                                                              font-weight: bold; font-size: 16px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);">
                                                        ✨ KÍCH HOẠT NGAY
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>

                                        <p style="font-size: 13px; color: #6b7280; margin: 15px 0 0 0; line-height: 1.6;">
                                            Hoặc copy link sau vào trình duyệt:<br>
                                            <span style="word-break: break-all; color: #667eea;">{{activationLink}}</span>
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <!-- WARNING BOX -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; margin: 25px 0;">
                                <tr>
                                    <td style="padding: 20px;">
                                        <p style="margin: 0 0 10px 0; color: #856404; font-size: 14px; font-weight: bold;">
                                            ⚠️ LƯU Ý BẢO MẬT:
                                        </p>
                                        <ul style="color: #856404; font-size: 14px; margin: 10px 0; padding-left: 20px; line-height: 1.6;">
                                            <li>Liên kết này chỉ có hiệu lực trong <strong>{{expirationTime}}</strong></li>
                                            <li>Chỉ sử dụng liên kết từ email chính thức này</li>
                                            <li>Không chia sẻ liên kết kích hoạt với người khác</li>
                                        </ul>
                                    </td>
                                </tr>
                            </table>

                            <p style="font-size: 14px; color: #6b7280; font-style: italic; margin: 25px 0 30px 0;">
                                Nếu bạn không đăng ký tài khoản này, vui lòng bỏ qua email này hoặc liên hệ với chúng tôi.
                            </p>

                            <!-- CHỮ KÝ NGƯỜI GỬI (ĐỘNG) -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 40px; padding-top: 25px; border-top: 2px solid #e0e0e0;">
                                <tr>
                                    <td>
                                        <p style="margin: 5px 0; font-size: 15px; color: #333;"><strong>Trân trọng,</strong></p>
                                        <br>
                                        <p style="margin: 5px 0; font-size: 16px; font-weight: bold; color: #667eea;">{{senderName}}</p>
                                        <p style="margin: 5px 0; color: #6b7280; font-size: 14px;">{{senderTitle}}</p>
                                        <p style="margin: 5px 0; color: #6b7280; font-size: 14px;">
                                            📧 <a href="mailto:{{supportEmail}}" style="color: #667eea; text-decoration: none;">{{supportEmail}}</a> |
                                            📞 {{supportPhone}}
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <!-- FOOTER CÔNG TY (ĐỘNG) -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
                                <tr>
                                    <td align="center">
                                        <p style="margin: 5px 0; font-weight: bold; font-size: 15px; color: #333;">{{companyName}}</p>
                                        <p style="margin: 5px 0; color: #6b7280; font-size: 13px;">{{companyAddress}}</p>
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- FOOTER -->
                    <tr>
                        <td style="background-color: #f8f9fa; padding: 20px 30px; text-align: center;">
                            <p style="margin: 5px 0; color: #9ca3af; font-size: 12px;">Email này được gửi tự động, vui lòng không trả lời.</p>
                            <p style="margin: 5px 0; color: #9ca3af; font-size: 12px;">© {{companyName}} - Tất cả quyền được bảo lưu</p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>

</body>
</html>',

    -- TEXT VERSION - Plain text, dùng biến động
    body_template_text = 'KÍCH HOẠT TÀI KHOẢN
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

🎉 CHÀO MỪNG BẠN!

Xin chào {{userName}},

Cảm ơn bạn đã đăng ký tài khoản tại {{companyName}}. Để hoàn tất quá trình đăng ký và bắt đầu sử dụng hệ thống, vui lòng kích hoạt tài khoản của bạn.

KÍCH HOẠT TÀI KHOẢN:
════════════════════════════════════════════════════════════════════════════════
Nhấp vào liên kết bên dưới để kích hoạt tài khoản:

{{activationLink}}

⚠️ LƯU Ý BẢO MẬT:
• Liên kết này chỉ có hiệu lực trong {{expirationTime}}
• Chỉ sử dụng liên kết từ email chính thức này
• Không chia sẻ liên kết kích hoạt với người khác

Nếu bạn không đăng ký tài khoản này, vui lòng bỏ qua email này hoặc liên hệ với chúng tôi.

════════════════════════════════════════════════════════════════════════════════
Trân trọng,

{{senderName}}
{{senderTitle}}
📧 {{supportEmail}} | 📞 {{supportPhone}}

{{companyName}}
{{companyAddress}}',

    updated_at = NOW()

WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- Verify kết quả
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '✅ ĐÃ UPDATE TEMPLATE_ACCOUNT_ACTIVATION' as status,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    subject_template,
    CASE WHEN body_template_html IS NOT NULL THEN '✅ CÓ (' || LENGTH(body_template_html) || ' chars)' ELSE '❌ KHÔNG' END as has_html,
    CASE WHEN body_template_text IS NOT NULL THEN '✅ CÓ (' || LENGTH(body_template_text) || ' chars)' ELSE '❌ KHÔNG' END as has_text,
    updated_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- Kiểm tra các biến trong template
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔍 KIỂM TRA BIẾN TRONG TEMPLATE' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    'userName' as variable_name,
    CASE WHEN body_template_html LIKE '%{{userName}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END as in_html
FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'
UNION ALL
SELECT 'activationLink', CASE WHEN body_template_html LIKE '%{{activationLink}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'
UNION ALL
SELECT 'senderName', CASE WHEN body_template_html LIKE '%{{senderName}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'
UNION ALL
SELECT 'supportEmail', CASE WHEN body_template_html LIKE '%{{supportEmail}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'
UNION ALL
SELECT 'supportPhone', CASE WHEN body_template_html LIKE '%{{supportPhone}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'
UNION ALL
SELECT 'companyName', CASE WHEN body_template_html LIKE '%{{companyName}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END
FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

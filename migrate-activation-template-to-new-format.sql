-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- MIGRATE TEMPLATE_ACCOUNT_ACTIVATION từ body_template → body_template_html/text
-- VÀ THÊM CHỮ KÝ SYSTEM ADMIN
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

UPDATE email_templates
SET
    -- Migrate body_template → body_template_text (giữ nguyên format text)
    body_template_text = body_template,

    -- Tạo HTML version với styling đẹp + chữ ký System Admin
    body_template_html = '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">

    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🎉 KÍCH HOẠT TÀI KHOẢN</h1>
        <p style="color: #f0f0f0; margin: 10px 0 0 0; font-size: 16px;">{{companyName}}</p>
    </div>

    <div style="background: white; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
        <h2 style="color: #667eea; margin-top: 0;">Xin chào {{userName}},</h2>

        <p style="font-size: 16px; line-height: 1.8;">
            Cảm ơn bạn đã đăng ký tài khoản tại <strong>{{companyName}}</strong>.
            Để hoàn tất quá trình đăng ký và bắt đầu sử dụng hệ thống, vui lòng kích hoạt tài khoản của bạn.
        </p>

        <div style="background: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin: 25px 0; border-radius: 4px;">
            <h3 style="color: #667eea; margin-top: 0; font-size: 18px;">🔐 KÍCH HOẠT TÀI KHOẢN</h3>
            <p style="margin: 15px 0;">Nhấp vào nút bên dưới để kích hoạt tài khoản:</p>
            <div style="text-align: center; margin: 25px 0;">
                <a href="{{activationLink}}"
                   style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                          color: white; padding: 15px 40px; text-decoration: none; border-radius: 50px;
                          font-weight: bold; font-size: 16px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);">
                    ✨ KÍCH HOẠT NGAY
                </a>
            </div>
            <p style="font-size: 13px; color: #6b7280; margin-top: 15px;">
                Hoặc copy link sau vào trình duyệt:<br>
                <span style="word-break: break-all; color: #667eea;">{{activationLink}}</span>
            </p>
        </div>

        <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 4px; margin: 25px 0;">
            <p style="margin: 0; color: #856404; font-size: 14px;">
                <strong>⚠️ LƯU Ý BẢO MẬT:</strong>
            </p>
            <ul style="color: #856404; font-size: 14px; margin: 10px 0; padding-left: 20px;">
                <li>Liên kết này chỉ có hiệu lực trong <strong>{{expirationTime}}</strong></li>
                <li>Chỉ sử dụng liên kết từ email chính thức này</li>
                <li>Không chia sẻ liên kết kích hoạt với người khác</li>
            </ul>
        </div>

        <p style="font-size: 14px; color: #6b7280; font-style: italic; margin-top: 25px;">
            Nếu bạn không đăng ký tài khoản này, vui lòng bỏ qua email này hoặc liên hệ với chúng tôi.
        </p>

        <!-- CHỮ KÝ SYSTEM ADMIN -->
        <div style="margin-top: 40px; padding-top: 25px; border-top: 2px solid #e0e0e0;">
            <p style="margin: 5px 0; font-size: 15px;"><strong>Trân trọng,</strong></p>
            <br/>
            <p style="margin: 5px 0; font-size: 16px; font-weight: bold; color: #667eea;">{{senderName}}</p>
            <p style="margin: 5px 0; color: #6b7280; font-size: 14px;">{{senderTitle}}</p>
            <p style="margin: 5px 0; color: #6b7280; font-size: 14px;">
                📧 <a href="mailto:{{supportEmail}}" style="color: #667eea; text-decoration: none;">{{supportEmail}}</a> |
                📞 {{supportPhone}}
            </p>
        </div>

        <!-- FOOTER CÔNG TY -->
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center;">
            <p style="margin: 5px 0; font-weight: bold; font-size: 15px; color: #333;">{{companyName}}</p>
            <p style="margin: 5px 0; color: #6b7280; font-size: 13px;">{{companyAddress}}</p>
        </div>
    </div>

    <div style="text-align: center; margin-top: 20px; padding: 20px; color: #9ca3af; font-size: 12px;">
        <p style="margin: 5px 0;">Email này được gửi tự động, vui lòng không trả lời.</p>
        <p style="margin: 5px 0;">© {{companyName}} - Tất cả quyền được bảo lưu</p>
    </div>

</body>
</html>',

    updated_at = NOW()

WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- Verify kết quả
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '✅ ĐÃ MIGRATE TEMPLATE' as status,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    CASE WHEN body_template_html IS NOT NULL THEN '✅ CÓ' ELSE '❌ KHÔNG' END as has_html,
    CASE WHEN body_template_text IS NOT NULL THEN '✅ CÓ' ELSE '❌ KHÔNG' END as has_text,
    CASE WHEN body_template_html LIKE '%{{senderName}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END as has_sender_name,
    CASE WHEN body_template_html LIKE '%{{supportEmail}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END as has_support_email,
    CASE WHEN body_template_html LIKE '%{{supportPhone}}%' THEN '✅ CÓ' ELSE '❌ KHÔNG' END as has_support_phone,
    LENGTH(body_template_html) as html_length,
    LENGTH(body_template_text) as text_length,
    updated_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

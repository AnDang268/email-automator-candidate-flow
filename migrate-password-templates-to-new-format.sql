-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- MIGRATE TEMPLATE_FORGOT_PASSWORD & TEMPLATE_PASSWORD_RESET
-- từ body_template → body_template_html/text
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- 1. TEMPLATE_FORGOT_PASSWORD
UPDATE email_templates
SET
    body_template_text = body_template,

    body_template_html = '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">

    <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🔐 KHÔI PHỤC MẬT KHẨU</h1>
    </div>

    <div style="background: white; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
        <h2 style="color: #f5576c; margin-top: 0;">Xin chào {{full_name}},</h2>

        <p style="font-size: 16px; line-height: 1.8;">
            Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản của bạn.
        </p>

        <div style="background: #f8f9fa; border-left: 4px solid #f5576c; padding: 20px; margin: 25px 0; border-radius: 4px;">
            <h3 style="color: #f5576c; margin-top: 0; font-size: 18px;">🔗 TẠO MẬT KHẨU MỚI</h3>
            <p style="margin: 15px 0;">Nhấp vào nút bên dưới để tạo mật khẩu mới:</p>
            <div style="text-align: center; margin: 25px 0;">
                <a href="{{recovery_url}}"
                   style="display: inline-block; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
                          color: white; padding: 15px 40px; text-decoration: none; border-radius: 50px;
                          font-weight: bold; font-size: 16px; box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4);">
                    🔑 ĐẶT LẠI MẬT KHẨU
                </a>
            </div>
            <p style="font-size: 13px; color: #6b7280; margin-top: 15px;">
                <strong>⏰ Liên kết này chỉ có hiệu lực trong 1 giờ.</strong>
            </p>
        </div>

        <div style="background: #e3f2fd; border: 1px solid #2196f3; padding: 15px; border-radius: 4px; margin: 25px 0;">
            <p style="margin: 0; color: #0d47a1; font-size: 14px;">
                <strong>📋 BƯỚC THỰC HIỆN:</strong>
            </p>
            <ol style="color: #0d47a1; font-size: 14px; margin: 10px 0; padding-left: 20px;">
                <li>Nhấp vào liên kết khôi phục</li>
                <li>Nhập mật khẩu mới (tối thiểu 8 ký tự)</li>
                <li>Xác nhận mật khẩu</li>
                <li>Đăng nhập với mật khẩu mới</li>
            </ol>
        </div>

        <div style="background: #ffebee; border: 1px solid #f44336; padding: 15px; border-radius: 4px; margin: 25px 0;">
            <p style="margin: 0; color: #c62828; font-size: 14px;">
                <strong>⚠️ LƯU Ý BẢO MẬT:</strong>
            </p>
            <ul style="color: #c62828; font-size: 14px; margin: 10px 0; padding-left: 20px;">
                <li>Không chia sẻ liên kết này với ai khác</li>
                <li>Nếu không phải bạn yêu cầu, vui lòng bỏ qua email này</li>
                <li>Liên hệ ngay nếu nghi ngờ tài khoản bị xâm phạm</li>
            </ul>
        </div>

        <div style="margin-top: 40px; padding-top: 25px; border-top: 2px solid #e0e0e0;">
            <p style="margin: 5px 0; font-size: 15px;"><strong>Trân trọng,</strong></p>
            <p style="margin: 5px 0; font-size: 14px; color: #6b7280;">Đội ngũ bảo mật</p>
            <p style="margin: 5px 0; font-weight: bold; font-size: 15px;">{{company_name}}</p>
        </div>

        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center; color: #6b7280; font-size: 13px;">
            <p style="margin: 5px 0;">
                📞 Hotline: {{support_phone}} | 📧 Email: {{support_email}}
            </p>
        </div>
    </div>

</body>
</html>',

    updated_at = NOW()

WHERE template_code = 'TEMPLATE_FORGOT_PASSWORD';

-- 2. TEMPLATE_PASSWORD_RESET
UPDATE email_templates
SET
    body_template_text = body_template,

    body_template_html = '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">

    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🔒 ĐẶT LẠI MẬT KHẨU</h1>
    </div>

    <div style="background: white; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
        <h2 style="color: #667eea; margin-top: 0;">Xin chào {{full_name}},</h2>

        <p style="font-size: 16px; line-height: 1.8;">
            Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.
        </p>

        <div style="background: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin: 25px 0; border-radius: 4px;">
            <h3 style="color: #667eea; margin-top: 0; font-size: 18px;">🔗 ĐẶT LẠI MẬT KHẨU</h3>
            <p style="margin: 15px 0;">Nhấp vào nút bên dưới để đặt lại mật khẩu:</p>
            <div style="text-align: center; margin: 25px 0;">
                <a href="{{reset_url}}"
                   style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                          color: white; padding: 15px 40px; text-decoration: none; border-radius: 50px;
                          font-weight: bold; font-size: 16px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);">
                    🔑 ĐẶT LẠI MẬT KHẨU
                </a>
            </div>
            <p style="font-size: 13px; color: #6b7280; margin-top: 15px;">
                <strong>⏰ Liên kết này sẽ hết hạn sau 24 giờ vì lý do bảo mật.</strong>
            </p>
        </div>

        <div style="background: #e3f2fd; border: 1px solid #2196f3; padding: 15px; border-radius: 4px; margin: 25px 0;">
            <p style="margin: 0; color: #0d47a1; font-size: 14px;">
                <strong>📋 HƯỚNG DẪN:</strong>
            </p>
            <ol style="color: #0d47a1; font-size: 14px; margin: 10px 0; padding-left: 20px;">
                <li>Nhấp vào liên kết trên</li>
                <li>Nhập mật khẩu mới</li>
                <li>Xác nhận mật khẩu mới</li>
                <li>Hoàn tất</li>
            </ol>
        </div>

        <p style="font-size: 14px; color: #6b7280; font-style: italic; margin-top: 25px;">
            Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.
        </p>

        <div style="margin-top: 40px; padding-top: 25px; border-top: 2px solid #e0e0e0;">
            <p style="margin: 5px 0; font-size: 15px;"><strong>Trân trọng,</strong></p>
            <p style="margin: 5px 0; font-size: 14px; color: #6b7280;">Đội ngũ hỗ trợ</p>
            <p style="margin: 5px 0; font-weight: bold; font-size: 15px;">{{company_name}}</p>
        </div>

        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center; color: #6b7280; font-size: 13px;">
            <p style="margin: 5px 0;">
                📧 Email: {{support_email}} | 🌐 Website: {{company_website}}
            </p>
        </div>
    </div>

</body>
</html>',

    updated_at = NOW()

WHERE template_code = 'TEMPLATE_PASSWORD_RESET';

-- Verify kết quả
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '✅ ĐÃ MIGRATE 2 TEMPLATES' as status,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    CASE WHEN body_template_html IS NOT NULL THEN '✅ CÓ' ELSE '❌ KHÔNG' END as has_html,
    CASE WHEN body_template_text IS NOT NULL THEN '✅ CÓ' ELSE '❌ KHÔNG' END as has_text,
    LENGTH(body_template_html) as html_length,
    LENGTH(body_template_text) as text_length,
    updated_at
FROM email_templates
WHERE template_code IN ('TEMPLATE_FORGOT_PASSWORD', 'TEMPLATE_PASSWORD_RESET')
ORDER BY template_code;

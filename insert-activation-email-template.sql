-- ============================================================
-- Script tạo template TEMPLATE_ACCOUNT_ACTIVATION
-- Sử dụng schema hiện tại của bảng email_templates
-- ============================================================

-- Xóa template cũ nếu có (để tránh duplicate)
DELETE FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- Insert template mới với column names đúng
INSERT INTO email_templates (
    template_code,
    template_name,
    subject_template,
    body_template,
    body_template_html,
    body_template_text,
    variables,
    is_active,
    category,
    description,
    created_at,
    updated_at
) VALUES (
    'TEMPLATE_ACCOUNT_ACTIVATION',
    'Kích hoạt tài khoản',
    'Kích hoạt tài khoản - {{userEmail}} | {{companyName}}',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kích hoạt tài khoản</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .container { background-color: #f8f9fa; padding: 30px; border-radius: 10px; border: 1px solid #dee2e6; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; color: #28a745; margin-bottom: 10px; }
        .subtitle { font-size: 16px; color: #6c757d; }
        .content { margin: 25px 0; }
        .activation-box { background-color: #ffffff; border: 2px solid #28a745; border-radius: 8px; padding: 20px; text-align: center; margin: 25px 0; }
        .activation-button { display: inline-block; background-color: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; margin: 10px 0; }
        .activation-button:hover { background-color: #218838; }
        .security-note { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; color: #856404; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; font-size: 14px; color: #6c757d; }
        .link-text { word-break: break-all; font-family: monospace; background-color: #f8f9fa; padding: 10px; border-radius: 3px; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="title">🎉 Chào mừng đến với {{companyName}}!</div>
            <div class="subtitle">Kích hoạt tài khoản của bạn</div>
        </div>

        <div class="content">
            <p>Xin chào <strong>{{userName}}</strong>,</p>

            <p>Cảm ơn bạn đã đăng ký tài khoản tại <strong>{{companyName}}</strong>. Để hoàn tất quá trình đăng ký và bắt đầu sử dụng hệ thống, vui lòng kích hoạt tài khoản của bạn.</p>

            <div class="activation-box">
                <p><strong>Nhấp vào nút bên dưới để kích hoạt tài khoản:</strong></p>
                <a href="{{activationLink}}" class="activation-button">🚀 Kích hoạt tài khoản</a>
                <p style="margin-top: 15px; font-size: 14px; color: #6c757d;">
                    Hoặc sao chép và dán liên kết này vào trình duyệt:
                </p>
                <div class="link-text">{{activationLink}}</div>
            </div>

            <div class="security-note">
                <strong>⚠️ Lưu ý bảo mật:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Liên kết này chỉ có hiệu lực trong <strong>{{expirationTime}}</strong></li>
                    <li>Chỉ sử dụng liên kết từ email chính thức này</li>
                    <li>Không chia sẻ liên kết kích hoạt với người khác</li>
                </ul>
            </div>

            <p>Nếu bạn không đăng ký tài khoản này, vui lòng bỏ qua email này hoặc liên hệ với chúng tôi.</p>
        </div>

        <div class="footer">
            <p><strong>{{companyName}}</strong></p>
            <p>Email: {{supportEmail}} | Điện thoại: {{supportPhone}}</p>
            <p>{{companyAddress}}</p>
        </div>
    </div>
</body>
</html>',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kích hoạt tài khoản</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .container { background-color: #f8f9fa; padding: 30px; border-radius: 10px; border: 1px solid #dee2e6; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; color: #28a745; margin-bottom: 10px; }
        .subtitle { font-size: 16px; color: #6c757d; }
        .content { margin: 25px 0; }
        .activation-box { background-color: #ffffff; border: 2px solid #28a745; border-radius: 8px; padding: 20px; text-align: center; margin: 25px 0; }
        .activation-button { display: inline-block; background-color: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; margin: 10px 0; }
        .activation-button:hover { background-color: #218838; }
        .security-note { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; color: #856404; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; font-size: 14px; color: #6c757d; }
        .link-text { word-break: break-all; font-family: monospace; background-color: #f8f9fa; padding: 10px; border-radius: 3px; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="title">🎉 Chào mừng đến với {{companyName}}!</div>
            <div class="subtitle">Kích hoạt tài khoản của bạn</div>
        </div>

        <div class="content">
            <p>Xin chào <strong>{{userName}}</strong>,</p>

            <p>Cảm ơn bạn đã đăng ký tài khoản tại <strong>{{companyName}}</strong>. Để hoàn tất quá trình đăng ký và bắt đầu sử dụng hệ thống, vui lòng kích hoạt tài khoản của bạn.</p>

            <div class="activation-box">
                <p><strong>Nhấp vào nút bên dưới để kích hoạt tài khoản:</strong></p>
                <a href="{{activationLink}}" class="activation-button">🚀 Kích hoạt tài khoản</a>
                <p style="margin-top: 15px; font-size: 14px; color: #6c757d;">
                    Hoặc sao chép và dán liên kết này vào trình duyệt:
                </p>
                <div class="link-text">{{activationLink}}</div>
            </div>

            <div class="security-note">
                <strong>⚠️ Lưu ý bảo mật:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Liên kết này chỉ có hiệu lực trong <strong>{{expirationTime}}</strong></li>
                    <li>Chỉ sử dụng liên kết từ email chính thức này</li>
                    <li>Không chia sẻ liên kết kích hoạt với người khác</li>
                </ul>
            </div>

            <p>Nếu bạn không đăng ký tài khoản này, vui lòng bỏ qua email này hoặc liên hệ với chúng tôi.</p>
        </div>

        <div class="footer">
            <p><strong>{{companyName}}</strong></p>
            <p>Email: {{supportEmail}} | Điện thoại: {{supportPhone}}</p>
            <p>{{companyAddress}}</p>
        </div>
    </div>
</body>
</html>',
    'KÍCH HOẠT TÀI KHOẢN
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

🎉 CHÀO MỪNG BẠN ĐẾN VỚI {{companyName}}!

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

LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
{{companyName}}
Email: {{supportEmail}} | Điện thoại: {{supportPhone}}
Địa chỉ: {{companyAddress}}',
    '[
        {"key": "userName", "label": "Tên người dùng", "required": true, "type": "text"},
        {"key": "userEmail", "label": "Email người dùng", "required": true, "type": "email"},
        {"key": "activationLink", "label": "Liên kết kích hoạt", "required": true, "type": "url"},
        {"key": "expirationTime", "label": "Thời gian hết hạn", "required": true, "type": "text", "defaultValue": "24 giờ"},
        {"key": "companyName", "label": "Tên công ty", "required": true, "type": "text", "defaultValue": "CÔNG TY TNHH KIÊN THÀNH TÍN"},
        {"key": "supportEmail", "label": "Email hỗ trợ", "required": false, "type": "email", "defaultValue": "nhansu@kienthanhtin.com"},
        {"key": "supportPhone", "label": "Số điện thoại hỗ trợ", "required": false, "type": "text", "defaultValue": "0123456789"},
        {"key": "companyAddress", "label": "Địa chỉ công ty", "required": false, "type": "text", "defaultValue": "66 An Dương Vương, P. An Lạc, TP. HCM"}
    ]'::jsonb,
    true,
    'system',
    'Template email kích hoạt tài khoản người dùng mới',
    NOW(),
    NOW()
);

-- Kiểm tra xem template đã được tạo chưa
SELECT
    template_code,
    template_name,
    is_active,
    created_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- ============================================================
-- HƯỚNG DẪN:
-- 1. Copy toàn bộ script này
-- 2. Vào Supabase Dashboard → SQL Editor
-- 3. Paste và Run
-- 4. Kiểm tra kết quả cuối cùng
-- 5. Sau đó test gửi email từ UI
-- ============================================================

-- Add authentication email templates for account activation, password reset, and forgot password
-- Extends existing email_templates table with system authentication templates

INSERT INTO public.email_templates (name, code, subject, htmlContent, textContent, variables, category, isActive)
SELECT * FROM (VALUES

-- Account Activation Template
(
    'Kích hoạt tài khoản',
    'TEMPLATE_ACCOUNT_ACTIVATION',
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
    ]',
    'system',
    true
),

-- Password Reset Template
(
    'Đặt lại mật khẩu',
    'TEMPLATE_PASSWORD_RESET',
    'Đặt lại mật khẩu - {{userEmail}} | {{companyName}}',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Đặt lại mật khẩu</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .container { background-color: #f8f9fa; padding: 30px; border-radius: 10px; border: 1px solid #dee2e6; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; color: #dc3545; margin-bottom: 10px; }
        .subtitle { font-size: 16px; color: #6c757d; }
        .content { margin: 25px 0; }
        .reset-box { background-color: #ffffff; border: 2px solid #dc3545; border-radius: 8px; padding: 20px; text-align: center; margin: 25px 0; }
        .reset-button { display: inline-block; background-color: #dc3545; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; margin: 10px 0; }
        .reset-button:hover { background-color: #c82333; }
        .security-note { background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 20px 0; color: #721c24; }
        .warning-box { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; color: #856404; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; font-size: 14px; color: #6c757d; }
        .link-text { word-break: break-all; font-family: monospace; background-color: #f8f9fa; padding: 10px; border-radius: 3px; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="title">🔐 Đặt lại mật khẩu</div>
            <div class="subtitle">Yêu cầu thay đổi mật khẩu của bạn</div>
        </div>

        <div class="content">
            <p>Xin chào <strong>{{userName}}</strong>,</p>

            <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>{{userEmail}}</strong> tại hệ thống {{companyName}}.</p>

            <div class="reset-box">
                <p><strong>Nhấp vào nút bên dưới để đặt lại mật khẩu:</strong></p>
                <a href="{{resetLink}}" class="reset-button">🔑 Đặt lại mật khẩu</a>
                <p style="margin-top: 15px; font-size: 14px; color: #6c757d;">
                    Hoặc sao chép và dán liên kết này vào trình duyệt:
                </p>
                <div class="link-text">{{resetLink}}</div>
            </div>

            <div class="security-note">
                <strong>🔒 Thông tin bảo mật:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Liên kết này chỉ có hiệu lực trong <strong>{{expirationTime}}</strong></li>
                    <li>Liên kết chỉ được sử dụng một lần duy nhất</li>
                    <li>Thời gian yêu cầu: {{requestTime}}</li>
                    <li>IP địa chỉ: {{requestIP}}</li>
                </ul>
            </div>

            <div class="warning-box">
                <strong>⚠️ Nếu bạn không yêu cầu đặt lại mật khẩu:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Hãy bỏ qua email này</li>
                    <li>Mật khẩu của bạn sẽ không bị thay đổi</li>
                    <li>Liên hệ ngay với bộ phận IT nếu nghi ngờ tài khoản bị xâm nhập</li>
                </ul>
            </div>
        </div>

        <div class="footer">
            <p><strong>{{companyName}}</strong></p>
            <p>Email: {{supportEmail}} | Điện thoại: {{supportPhone}}</p>
            <p>{{companyAddress}}</p>
        </div>
    </div>
</body>
</html>',
    'ĐẶT LẠI MẬT KHẨU
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

🔐 YÊU CẦU ĐẶT LẠI MẬT KHẨU

Xin chào {{userName}},

Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản {{userEmail}} tại hệ thống {{companyName}}.

ĐẶT LẠI MẬT KHẨU:
════════════════════════════════════════════════════════════════════════════════
Nhấp vào liên kết bên dưới để đặt lại mật khẩu:

{{resetLink}}

🔒 THÔNG TIN BẢO MẬT:
• Liên kết này chỉ có hiệu lực trong {{expirationTime}}
• Liên kết chỉ được sử dụng một lần duy nhất
• Thời gian yêu cầu: {{requestTime}}
• IP địa chỉ: {{requestIP}}

⚠️ NẾU BẠN KHÔNG YÊU CẦU ĐẶT LẠI MẬT KHẨU:
• Hãy bỏ qua email này
• Mật khẩu của bạn sẽ không bị thay đổi
• Liên hệ ngay với bộ phận IT nếu nghi ngờ tài khoản bị xâm nhập

LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
{{companyName}}
Email: {{supportEmail}} | Điện thoại: {{supportPhone}}
Địa chỉ: {{companyAddress}}',
    '[
        {"key": "userName", "label": "Tên người dùng", "required": true, "type": "text"},
        {"key": "userEmail", "label": "Email người dùng", "required": true, "type": "email"},
        {"key": "resetLink", "label": "Liên kết đặt lại mật khẩu", "required": true, "type": "url"},
        {"key": "expirationTime", "label": "Thời gian hết hạn", "required": true, "type": "text", "defaultValue": "1 giờ"},
        {"key": "requestTime", "label": "Thời gian yêu cầu", "required": true, "type": "text"},
        {"key": "requestIP", "label": "Địa chỉ IP yêu cầu", "required": false, "type": "text"},
        {"key": "companyName", "label": "Tên công ty", "required": true, "type": "text", "defaultValue": "CÔNG TY TNHH KIÊN THÀNH TÍN"},
        {"key": "supportEmail", "label": "Email hỗ trợ", "required": false, "type": "email", "defaultValue": "nhansu@kienthanhtin.com"},
        {"key": "supportPhone", "label": "Số điện thoại hỗ trợ", "required": false, "type": "text", "defaultValue": "0123456789"},
        {"key": "companyAddress", "label": "Địa chỉ công ty", "required": false, "type": "text", "defaultValue": "66 An Dương Vương, P. An Lạc, TP. HCM"}
    ]',
    'system',
    true
),

-- Forgot Password Template
(
    'Quên mật khẩu',
    'TEMPLATE_FORGOT_PASSWORD',
    'Hướng dẫn khôi phục mật khẩu - {{userEmail}} | {{companyName}}',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Quên mật khẩu</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .container { background-color: #f8f9fa; padding: 30px; border-radius: 10px; border: 1px solid #dee2e6; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; color: #17a2b8; margin-bottom: 10px; }
        .subtitle { font-size: 16px; color: #6c757d; }
        .content { margin: 25px 0; }
        .recovery-box { background-color: #ffffff; border: 2px solid #17a2b8; border-radius: 8px; padding: 20px; text-align: center; margin: 25px 0; }
        .recovery-button { display: inline-block; background-color: #17a2b8; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; margin: 10px 0; }
        .recovery-button:hover { background-color: #138496; }
        .steps-box { background-color: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0; color: #0c5460; }
        .info-box { background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0; color: #155724; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; font-size: 14px; color: #6c757d; }
        .link-text { word-break: break-all; font-family: monospace; background-color: #f8f9fa; padding: 10px; border-radius: 3px; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="title">🔍 Khôi phục mật khẩu</div>
            <div class="subtitle">Hướng dẫn lấy lại mật khẩu của bạn</div>
        </div>

        <div class="content">
            <p>Xin chào <strong>{{userName}}</strong>,</p>

            <p>Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản <strong>{{userEmail}}</strong> tại hệ thống {{companyName}}.</p>

            <div class="recovery-box">
                <p><strong>Nhấp vào nút bên dưới để bắt đầu quá trình khôi phục:</strong></p>
                <a href="{{recoveryLink}}" class="recovery-button">🔄 Khôi phục mật khẩu</a>
                <p style="margin-top: 15px; font-size: 14px; color: #6c757d;">
                    Hoặc sao chép và dán liên kết này vào trình duyệt:
                </p>
                <div class="link-text">{{recoveryLink}}</div>
            </div>

            <div class="steps-box">
                <strong>📋 Các bước khôi phục mật khẩu:</strong>
                <ol style="margin: 10px 0; padding-left: 20px;">
                    <li>Nhấp vào liên kết khôi phục ở trên</li>
                    <li>Nhập email {{userEmail}} để xác minh</li>
                    <li>Trả lời câu hỏi bảo mật (nếu có)</li>
                    <li>Tạo mật khẩu mới theo yêu cầu bảo mật</li>
                    <li>Đăng nhập với mật khẩu mới</li>
                </ol>
            </div>

            <div class="info-box">
                <strong>💡 Lưu ý quan trọng:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Liên kết có hiệu lực trong <strong>{{expirationTime}}</strong></li>
                    <li>Mật khẩu mới phải có ít nhất 8 ký tự</li>
                    <li>Bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt</li>
                    <li>Không sử dụng mật khẩu cũ</li>
                </ul>
            </div>

            <p>Nếu bạn không yêu cầu khôi phục mật khẩu, vui lòng bỏ qua email này và liên hệ với bộ phận IT ngay lập tức.</p>
        </div>

        <div class="footer">
            <p><strong>{{companyName}}</strong></p>
            <p>Email: {{supportEmail}} | Điện thoại: {{supportPhone}}</p>
            <p>{{companyAddress}}</p>
        </div>
    </div>
</body>
</html>',
    'KHÔI PHỤC MẬT KHẨU
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

🔍 HƯỚNG DẪN LẤY LẠI MẬT KHẨU

Xin chào {{userName}},

Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản {{userEmail}} tại hệ thống {{companyName}}.

KHÔI PHỤC MẬT KHẨU:
════════════════════════════════════════════════════════════════════════════════
Nhấp vào liên kết bên dưới để bắt đầu quá trình khôi phục:

{{recoveryLink}}

📋 CÁC BƯỚC KHÔI PHỤC MẬT KHẨU:
1. Nhấp vào liên kết khôi phục ở trên
2. Nhập email {{userEmail}} để xác minh
3. Trả lời câu hỏi bảo mật (nếu có)
4. Tạo mật khẩu mới theo yêu cầu bảo mật
5. Đăng nhập với mật khẩu mới

💡 LƯU Ý QUAN TRỌNG:
• Liên kết có hiệu lực trong {{expirationTime}}
• Mật khẩu mới phải có ít nhất 8 ký tự
• Bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt
• Không sử dụng mật khẩu cũ

Nếu bạn không yêu cầu khôi phục mật khẩu, vui lòng bỏ qua email này và liên hệ với bộ phận IT ngay lập tức.

LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
{{companyName}}
Email: {{supportEmail}} | Điện thoại: {{supportPhone}}
Địa chỉ: {{companyAddress}}',
    '[
        {"key": "userName", "label": "Tên người dùng", "required": true, "type": "text"},
        {"key": "userEmail", "label": "Email người dùng", "required": true, "type": "email"},
        {"key": "recoveryLink", "label": "Liên kết khôi phục mật khẩu", "required": true, "type": "url"},
        {"key": "expirationTime", "label": "Thời gian hết hạn", "required": true, "type": "text", "defaultValue": "2 giờ"},
        {"key": "companyName", "label": "Tên công ty", "required": true, "type": "text", "defaultValue": "CÔNG TY TNHH KIÊN THÀNH TÍN"},
        {"key": "supportEmail", "label": "Email hỗ trợ", "required": false, "type": "email", "defaultValue": "nhansu@kienthanhtin.com"},
        {"key": "supportPhone", "label": "Số điện thoại hỗ trợ", "required": false, "type": "text", "defaultValue": "0123456789"},
        {"key": "companyAddress", "label": "Địa chỉ công ty", "required": false, "type": "text", "defaultValue": "66 An Dương Vương, P. An Lạc, TP. HCM"}
    ]',
    'system',
    true
),

-- Two-Factor Authentication Template
(
    'Xác thực hai yếu tố',
    'TEMPLATE_TWO_FACTOR_AUTH',
    'Mã xác thực đăng nhập - {{userEmail}} | {{companyName}}',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Xác thực hai yếu tố</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .container { background-color: #f8f9fa; padding: 30px; border-radius: 10px; border: 1px solid #dee2e6; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; color: #007bff; margin-bottom: 10px; }
        .subtitle { font-size: 16px; color: #6c757d; }
        .content { margin: 25px 0; }
        .code-box { background-color: #ffffff; border: 3px solid #007bff; border-radius: 10px; padding: 30px; text-align: center; margin: 25px 0; }
        .auth-code { font-size: 36px; font-weight: bold; color: #007bff; letter-spacing: 8px; margin: 15px 0; font-family: monospace; background-color: #f8f9fa; padding: 15px; border-radius: 5px; }
        .timer-box { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; color: #856404; text-align: center; }
        .security-info { background-color: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0; color: #0c5460; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; font-size: 14px; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="title">🔐 Xác thực đăng nhập</div>
            <div class="subtitle">Mã bảo mật cho tài khoản của bạn</div>
        </div>

        <div class="content">
            <p>Xin chào <strong>{{userName}}</strong>,</p>

            <p>Có một lần đăng nhập mới vào tài khoản {{userEmail}} tại hệ thống {{companyName}}. Để hoàn tất đăng nhập, vui lòng sử dụng mã xác thực bên dưới:</p>

            <div class="code-box">
                <p><strong>Mã xác thực của bạn:</strong></p>
                <div class="auth-code">{{authCode}}</div>
                <p style="font-size: 14px; color: #6c757d; margin-top: 15px;">
                    Nhập mã này vào trang đăng nhập để tiếp tục
                </p>
            </div>

            <div class="timer-box">
                <strong>⏱️ Mã này sẽ hết hạn sau {{expirationMinutes}} phút</strong><br>
                Thời gian tạo: {{generationTime}}
            </div>

            <div class="security-info">
                <strong>🛡️ Thông tin bảo mật:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Thiết bị: {{deviceInfo}}</li>
                    <li>Địa chỉ IP: {{loginIP}}</li>
                    <li>Thời gian đăng nhập: {{loginTime}}</li>
                    <li>Vị trí (ước tính): {{location}}</li>
                </ul>
            </div>

            <p><strong>Nếu đây không phải là bạn:</strong></p>
            <ul>
                <li>Không sử dụng mã này</li>
                <li>Đổi mật khẩu ngay lập tức</li>
                <li>Liên hệ bộ phận IT để báo cáo sự cố</li>
            </ul>
        </div>

        <div class="footer">
            <p><strong>{{companyName}}</strong></p>
            <p>Email: {{supportEmail}} | Điện thoại: {{supportPhone}}</p>
        </div>
    </div>
</body>
</html>',
    'XÁC THỰC ĐĂNG NHẬP
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

🔐 MÃ BẢO MẬT CHO TÀI KHOẢN CỦA BẠN

Xin chào {{userName}},

Có một lần đăng nhập mới vào tài khoản {{userEmail}} tại hệ thống {{companyName}}. Để hoàn tất đăng nhập, vui lòng sử dụng mã xác thực bên dưới:

MÃ XÁC THỰC:
════════════════════════════════════════════════════════════════════════════════

    {{authCode}}

Nhập mã này vào trang đăng nhập để tiếp tục.

⏱️ MÃ NÀY SẼ HẾT HẠN SAU {{expirationMinutes}} PHÚT
Thời gian tạo: {{generationTime}}

🛡️ THÔNG TIN BẢO MẬT:
• Thiết bị: {{deviceInfo}}
• Địa chỉ IP: {{loginIP}}
• Thời gian đăng nhập: {{loginTime}}
• Vị trí (ước tính): {{location}}

NẾU ĐÂY KHÔNG PHẢI LÀ BẠN:
• Không sử dụng mã này
• Đổi mật khẩu ngay lập tức
• Liên hệ bộ phận IT để báo cáo sự cố

LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
{{companyName}}
Email: {{supportEmail}} | Điện thoại: {{supportPhone}}',
    '[
        {"key": "userName", "label": "Tên người dùng", "required": true, "type": "text"},
        {"key": "userEmail", "label": "Email người dùng", "required": true, "type": "email"},
        {"key": "authCode", "label": "Mã xác thực", "required": true, "type": "text"},
        {"key": "expirationMinutes", "label": "Thời gian hết hạn (phút)", "required": true, "type": "number", "defaultValue": "10"},
        {"key": "generationTime", "label": "Thời gian tạo mã", "required": true, "type": "text"},
        {"key": "deviceInfo", "label": "Thông tin thiết bị", "required": false, "type": "text"},
        {"key": "loginIP", "label": "Địa chỉ IP đăng nhập", "required": false, "type": "text"},
        {"key": "loginTime", "label": "Thời gian đăng nhập", "required": true, "type": "text"},
        {"key": "location", "label": "Vị trí đăng nhập", "required": false, "type": "text"},
        {"key": "companyName", "label": "Tên công ty", "required": true, "type": "text", "defaultValue": "CÔNG TY TNHH KIÊN THÀNH TÍN"},
        {"key": "supportEmail", "label": "Email hỗ trợ", "required": false, "type": "email", "defaultValue": "nhansu@kienthanhtin.com"},
        {"key": "supportPhone", "label": "Số điện thoại hỗ trợ", "required": false, "type": "text", "defaultValue": "0123456789"}
    ]',
    'system',
    true
)

) AS auth_templates(name, code, subject, htmlContent, textContent, variables, category, isActive)
WHERE NOT EXISTS (
    SELECT 1 FROM public.email_templates
    WHERE code = auth_templates.code
);

-- Add user authentication tables for email functionality
CREATE TABLE IF NOT EXISTS public.user_auth_tokens (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    token_type TEXT NOT NULL CHECK (token_type IN ('activation', 'password_reset', 'forgot_password', '2fa')),
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb,
    UNIQUE(token_hash)
);

-- Create indices for performance
CREATE INDEX IF NOT EXISTS idx_user_auth_tokens_user_id ON public.user_auth_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_user_auth_tokens_type ON public.user_auth_tokens (token_type);
CREATE INDEX IF NOT EXISTS idx_user_auth_tokens_hash ON public.user_auth_tokens (token_hash);
CREATE INDEX IF NOT EXISTS idx_user_auth_tokens_expires ON public.user_auth_tokens (expires_at);

-- Add RLS policies for user_auth_tokens
ALTER TABLE public.user_auth_tokens ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own tokens
CREATE POLICY "Users can view own auth tokens" ON public.user_auth_tokens
    FOR SELECT USING (auth.uid() = user_id);

-- Policy: System can manage auth tokens
CREATE POLICY "System can manage auth tokens" ON public.user_auth_tokens
    FOR ALL USING (auth.role() = 'service_role');

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_auth_tokens TO authenticated;
GRANT ALL ON public.user_auth_tokens TO service_role;

-- Add comments
COMMENT ON TABLE public.user_auth_tokens IS 'Authentication tokens for email-based user verification (activation, password reset, 2FA)';
COMMENT ON COLUMN public.user_auth_tokens.token_type IS 'Type of authentication token: activation, password_reset, forgot_password, 2fa';
COMMENT ON COLUMN public.user_auth_tokens.token_hash IS 'Hashed version of the actual token for security';
COMMENT ON COLUMN public.user_auth_tokens.metadata IS 'Additional data like IP address, device info, etc.';
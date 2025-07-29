-- Email Templates for User Automation
-- Creates templates for user activation, temporary passwords, and welcome emails

-- Insert email templates for user automation
INSERT INTO public.email_templates (
    template_code,
    template_name,
    subject_template,
    body_template,
    variables,
    is_active,
    created_by
) VALUES 

-- Template for user activation email
(
    'TEMPLATE_USER_ACTIVATION',
    'User Account Activation',
    'Kích hoạt tài khoản của bạn - {{full_name}}',
    '<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #4F46E5; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Chào mừng đến với hệ thống</h1>
        </div>
        <div class="content">
            <p>Xin chào <strong>{{full_name}}</strong>,</p>
            
            <p>Tài khoản của bạn đã được tạo thành công. Vui lòng kích hoạt tài khoản bằng cách nhấp vào nút bên dưới:</p>
            
            <p style="text-align: center;">
                <a href="{{redirect_url}}?token={{activation_token}}&action=activate" class="button">
                    Kích hoạt tài khoản
                </a>
            </p>
            
            <p><strong>Thông tin tài khoản:</strong><br>
            Email: {{email}}<br>
            Thời gian tạo: {{created_at}}</p>
            
            <p>Nếu bạn không thể nhấp vào nút, vui lòng sao chép và dán liên kết sau vào trình duyệt:</p>
            <p style="word-break: break-all; background: #eee; padding: 10px; border-radius: 4px;">
                {{redirect_url}}?token={{activation_token}}&action=activate
            </p>
            
            <p>Liên kết này sẽ hết hạn sau 24 giờ.</p>
        </div>
        <div class="footer">
            <p>Email này được gửi tự động. Vui lòng không trả lời email này.</p>
        </div>
    </div>
</body>
</html>',
    '{"full_name": "Tên người dùng", "email": "email@example.com", "activation_token": "token", "redirect_url": "URL chuyển hướng", "created_at": "Thời gian tạo"}',
    true,
    'system'
),

-- Template for temporary password email
(
    'TEMPLATE_TEMP_PASSWORD',
    'Temporary Password for New Account',
    'Mật khẩu tạm thời cho tài khoản - {{full_name}}',
    '<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #059669; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .password-box { background: #e5e7eb; padding: 15px; border-radius: 5px; text-align: center; font-size: 18px; font-weight: bold; margin: 20px 0; }
        .button { display: inline-block; background: #059669; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .warning { background: #fef3cd; border: 1px solid #facc15; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Mật khẩu tạm thời</h1>
        </div>
        <div class="content">
            <p>Xin chào <strong>{{full_name}}</strong>,</p>
            
            <p>Tài khoản của bạn đã được tạo thành công. Dưới đây là thông tin đăng nhập:</p>
            
            <p><strong>Email:</strong> {{email}}</p>
            <p><strong>Mật khẩu tạm thời:</strong></p>
            <div class="password-box">{{temp_password}}</div>
            
            <div class="warning">
                <strong>⚠️ Quan trọng:</strong> Vui lòng đổi mật khẩu ngay sau khi đăng nhập lần đầu để bảo mật tài khoản.
            </div>
            
            <p style="text-align: center;">
                <a href="{{redirect_url}}?action=login" class="button">
                    Đăng nhập ngay
                </a>
            </p>
            
            <p><strong>Hướng dẫn:</strong></p>
            <ol>
                <li>Nhấp vào nút "Đăng nhập ngay" hoặc truy cập trang đăng nhập</li>
                <li>Sử dụng email và mật khẩu tạm thời để đăng nhập</li>
                <li>Đổi mật khẩu mới ngay sau khi đăng nhập thành công</li>
            </ol>
        </div>
        <div class="footer">
            <p>Email này được gửi tự động. Vui lòng không trả lời email này.</p>
        </div>
    </div>
</body>
</html>',
    '{"full_name": "Tên người dùng", "email": "email@example.com", "temp_password": "mật khẩu tạm thời", "redirect_url": "URL đăng nhập"}',
    true,
    'system'
),

-- Template for welcome email with complete information
(
    'TEMPLATE_WELCOME_COMPLETE',
    'Welcome Email with Activation and Password',
    'Chào mừng {{full_name}} - Thông tin tài khoản đầy đủ',
    '<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #7C3AED; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .password-box { background: #e5e7eb; padding: 15px; border-radius: 5px; text-align: center; font-size: 18px; font-weight: bold; margin: 15px 0; }
        .button { display: inline-block; background: #7C3AED; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 5px; }
        .warning { background: #fef3cd; border: 1px solid #facc15; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .steps { background: #f0f9ff; border-left: 4px solid #0ea5e9; padding: 20px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎉 Chào mừng bạn!</h1>
        </div>
        <div class="content">
            <p>Xin chào <strong>{{full_name}}</strong>,</p>
            
            <p>Chào mừng bạn đến với hệ thống! Tài khoản của bạn đã được tạo thành công.</p>
            
            <p><strong>Thông tin đăng nhập:</strong><br>
            Email: {{email}}<br>
            Vai trò: {{user_role}}</p>
            
            <p><strong>Mật khẩu tạm thời:</strong></p>
            <div class="password-box">{{temp_password}}</div>
            
            <div class="warning">
                <strong>⚠️ Quan trọng:</strong> Bạn cần kích hoạt tài khoản và đổi mật khẩu để sử dụng đầy đủ tính năng.
            </div>
            
            <div class="steps">
                <h3>📋 Các bước tiếp theo:</h3>
                <ol>
                    <li><strong>Kích hoạt tài khoản:</strong> Nhấp vào nút bên dưới để kích hoạt</li>
                    <li><strong>Đăng nhập:</strong> Sử dụng email và mật khẩu tạm thời</li>
                    <li><strong>Đổi mật khẩu:</strong> Tạo mật khẩu mới để bảo mật</li>
                </ol>
            </div>
            
            <p style="text-align: center;">
                <a href="{{redirect_url}}?token={{activation_token}}&action=activate" class="button">
                    Kích hoạt tài khoản
                </a>
                <a href="{{redirect_url}}?action=login" class="button">
                    Đăng nhập
                </a>
            </p>
        </div>
        <div class="footer">
            <p>Email này được gửi tự động. Vui lòng không trả lời email này.</p>
        </div>
    </div>
</body>
</html>',
    '{"full_name": "Tên người dùng", "email": "email@example.com", "temp_password": "mật khẩu tạm thời", "activation_token": "token kích hoạt", "redirect_url": "URL chuyển hướng", "user_role": "vai trò người dùng"}',
    true,
    'system'
),

-- Template for basic welcome email
(
    'TEMPLATE_WELCOME_BASIC',
    'Basic Welcome Email',
    'Chào mừng {{full_name}} đến với hệ thống',
    '<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Chào mừng!</h1>
        </div>
        <div class="content">
            <p>Xin chào <strong>{{full_name}}</strong>,</p>
            
            <p>Chào mừng bạn đến với hệ thống! Tài khoản của bạn đã được tạo thành công.</p>
            
            <p><strong>Email tài khoản:</strong> {{email}}<br>
            <strong>Vai trò:</strong> {{user_role}}</p>
            
            <p>Bạn có thể đăng nhập vào hệ thống để bắt đầu sử dụng.</p>
            
            <p style="text-align: center;">
                <a href="{{redirect_url}}" class="button">
                    Truy cập hệ thống
                </a>
            </p>
            
            <p>Nếu bạn cần hỗ trợ, vui lòng liên hệ với đội ngũ quản trị.</p>
        </div>
        <div class="footer">
            <p>Email này được gửi tự động. Vui lòng không trả lời email này.</p>
        </div>
    </div>
</body>
</html>',
    '{"full_name": "Tên người dùng", "email": "email@example.com", "redirect_url": "URL hệ thống", "user_role": "vai trò người dùng"}',
    true,
    'system'
)

ON CONFLICT (template_code) DO UPDATE SET
    template_name = EXCLUDED.template_name,
    subject_template = EXCLUDED.subject_template,
    body_template = EXCLUDED.body_template,
    variables = EXCLUDED.variables,
    updated_at = NOW();

-- Update application_status_options to reference new templates if needed
UPDATE public.application_status_options 
SET template_code = CASE 
    WHEN code = 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
    WHEN code = 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
    WHEN code = 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
    ELSE template_code
END
WHERE template_code IS NULL OR template_code IN ('TEMPLATE_INTERVIEW_INVITATION', 'TEMPLATE_JOB_OFFER', 'TEMPLATE_POLITE_REJECTION');

-- Verification: Check all templates
SELECT template_code, template_name, is_active 
FROM public.email_templates 
WHERE template_code LIKE 'TEMPLATE_%' 
ORDER BY template_code;
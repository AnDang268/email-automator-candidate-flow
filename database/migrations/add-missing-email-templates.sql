-- =====================================================
-- THÊM EMAIL TEMPLATES CỰC KỲ ĐẸP CHO HỆ THỐNG
-- =====================================================

-- Xóa templates cũ nếu có
DELETE FROM email_templates WHERE code IN (
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_APPLICATION_RECEIVED'
);

-- 1. TEMPLATE JOB OFFER (cho status ACCEPT)
INSERT INTO email_templates (
    template_name,
    code,
    subject_template,
    text_content,
    html_content,
    variables,
    category,
    description,
    isActive,
    created_at,
    updated_at
) VALUES (
    'Thư mời nhận việc',
    'TEMPLATE_JOB_OFFER',
    '🎉 Chúc mừng {{candidateName}} - Chấp nhận vị trí {{position}} tại Kiên Thành Tín',
    'Chúc mừng {{candidateName}},

Chúng tôi vui mừng thông báo rằng bạn đã được chấp nhận cho vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN.

Chi tiết công việc:
- Vị trí: {{position}}
- Phòng ban: {{department}}
- Ngày bắt đầu: {{startDate}}
- Lương: Sẽ được thảo luận chi tiết

Vui lòng xác nhận nhận việc trong vòng 3 ngày làm việc.

Trân trọng,
{{hrName}}
Phòng Nhân sự - Kiên Thành Tín
Email: nhansu@kienthanhtin.com | Phone: 0123456789',
    '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
        .highlight { background: #e8f5e8; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin: 20px 0; }
        .details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        .logo { font-size: 24px; font-weight: bold; }
        .celebration { font-size: 48px; margin: 10px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">KIÊN THÀNH TÍN</div>
            <div class="celebration">🎉</div>
            <h1>Chúc mừng {{candidateName}}!</h1>
            <p>Bạn đã được chấp nhận vào đội ngũ của chúng tôi</p>
        </div>

        <div class="content">
            <div class="highlight">
                <h2>🎯 Thông báo quan trọng</h2>
                <p><strong>Bạn đã được chính thức chấp nhận cho vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN!</strong></p>
            </div>

            <div class="details">
                <h3>📋 Chi tiết công việc</h3>
                <ul>
                    <li><strong>Vị trí:</strong> {{position}}</li>
                    <li><strong>Phòng ban:</strong> {{department}}</li>
                    <li><strong>Ngày bắt đầu:</strong> {{startDate}}</li>
                    <li><strong>Địa điểm:</strong> Văn phòng Kiên Thành Tín</li>
                    <li><strong>Thời gian làm việc:</strong> 8:00 - 17:00, Thứ 2 - Thứ 6</li>
                </ul>
            </div>

            <div class="details">
                <h3>📞 Bước tiếp theo</h3>
                <p>Vui lòng:</p>
                <ol>
                    <li>Xác nhận nhận việc trong vòng <strong>3 ngày làm việc</strong></li>
                    <li>Chuẩn bị các giấy tờ cần thiết (CMND, bằng cấp, sơ yếu lý lịch)</li>
                    <li>Liên hệ với chúng tôi để sắp xếp ngày nhận việc</li>
                </ol>
            </div>

            <p>Chúng tôi rất mong chờ được làm việc cùng bạn!</p>
        </div>

        <div class="footer">
            <p><strong>{{hrName}}</strong><br>
            Phòng Nhân sự - CÔNG TY TNHH KIÊN THÀNH TÍN<br>
            📧 nhansu@kienthanhtin.com | 📞 0123456789</p>
        </div>
    </div>
</body>
</html>',
    '["candidateName", "position", "department", "startDate", "hrName"]',
    'recruitment',
    'Template cho email chấp nhận ứng viên (status ACCEPT)',
    true,
    NOW(),
    NOW()
);

-- 2. TEMPLATE INTERVIEW INVITATION (cho status INTERVIEW)
INSERT INTO email_templates (
    template_name,
    code,
    subject_template,
    text_content,
    html_content,
    variables,
    category,
    description,
    isActive,
    created_at,
    updated_at
) VALUES (
    'Thư mời phỏng vấn',
    'TEMPLATE_INTERVIEW_INVITATION',
    '📅 Thư mời phỏng vấn - {{candidateName}} | {{position}} tại Kiên Thành Tín',
    'Xin chào {{candidateName}},

Cảm ơn bạn đã quan tâm đến vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN.

Chúng tôi rất ấn tượng với hồ sơ của bạn và muốn mời bạn tham gia phỏng vấn:

Chi tiết phỏng vấn:
- Thời gian: {{interviewDate}} {{interviewTime}}
- Địa điểm: {{interviewLocation}}
- Người phỏng vấn: {{interviewer}}
- Thời gian dự kiến: 30-45 phút

Vui lòng xác nhận tham gia và chuẩn bị:
- CV in bản cứng
- Bằng cấp liên quan
- Câu hỏi về công ty/vị trí

Trân trọng,
{{hrName}}
Phòng Nhân sự - Kiên Thành Tín',
    '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #4285f4 0%, #34a853 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
        .interview-box { background: #e3f2fd; padding: 20px; border-radius: 8px; border-left: 4px solid #2196f3; margin: 20px 0; }
        .details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📅 Thư mời phỏng vấn</h1>
            <p>CÔNG TY TNHH KIÊN THÀNH TÍN</p>
        </div>

        <div class="content">
            <p>Xin chào <strong>{{candidateName}}</strong>,</p>

            <p>Cảm ơn bạn đã quan tâm đến vị trí <strong>{{position}}</strong> tại công ty chúng tôi.</p>

            <div class="interview-box">
                <h3>📋 Chi tiết phỏng vấn</h3>
                <ul>
                    <li><strong>Thời gian:</strong> {{interviewDate}} lúc {{interviewTime}}</li>
                    <li><strong>Địa điểm:</strong> {{interviewLocation}}</li>
                    <li><strong>Người phỏng vấn:</strong> {{interviewer}}</li>
                    <li><strong>Thời gian dự kiến:</strong> 30-45 phút</li>
                </ul>
            </div>

            <div class="details">
                <h3>📝 Chuẩn bị cho phỏng vấn</h3>
                <p>Vui lòng mang theo:</p>
                <ul>
                    <li>CV in bản cứng</li>
                    <li>Bằng cấp và chứng chỉ liên quan</li>
                    <li>Các câu hỏi về công ty/vị trí (nếu có)</li>
                </ul>
            </div>

            <p>Vui lòng xác nhận tham gia phỏng vấn qua email này.</p>
        </div>

        <div class="footer">
            <p><strong>{{hrName}}</strong><br>
            Phòng Nhân sự - CÔNG TY TNHH KIÊN THÀNH TÍN<br>
            📧 nhansu@kienthanhtin.com | 📞 0123456789</p>
        </div>
    </div>
</body>
</html>',
    '["candidateName", "position", "interviewDate", "interviewTime", "interviewLocation", "interviewer", "hrName"]',
    'recruitment',
    'Template cho email mời phỏng vấn (status INTERVIEW)',
    true,
    NOW(),
    NOW()
);

-- 3. TEMPLATE POLITE REJECTION (cho status REJECT)
INSERT INTO email_templates (
    template_name,
    code,
    subject_template,
    text_content,
    html_content,
    variables,
    category,
    description,
    isActive,
    created_at,
    updated_at
) VALUES (
    'Thư từ chối lịch sự',
    'TEMPLATE_POLITE_REJECTION',
    'Thông báo kết quả - {{candidateName}} | {{position}} tại Kiên Thành Tín',
    'Xin chào {{candidateName}},

Cảm ơn bạn đã quan tâm đến vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN và dành thời gian tham gia quá trình tuyển dụng.

Sau khi xem xét kỹ lưỡng, chúng tôi quyết định tiếp tục với ứng viên khác phù hợp hơn với yêu cầu hiện tại.

Tuy nhiên, chúng tôi rất ấn tượng với hồ sơ của bạn và khuyến khích bạn ứng tuyển cho các vị trí khác trong tương lai.

Chúng tôi sẽ lưu hồ sơ của bạn trong 6 tháng để xem xét cho các cơ hội phù hợp.

Chúc bạn thành công trong việc tìm kiếm cơ hội nghề nghiệp!

Trân trọng,
{{hrName}}
Phòng Nhân sự - Kiên Thành Tín',
    '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #ff7043 0%, #ff5722 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
        .message-box { background: #fff3e0; padding: 20px; border-radius: 8px; border-left: 4px solid #ff9800; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Thông báo kết quả</h1>
            <p>CÔNG TY TNHH KIÊN THÀNH TÍN</p>
        </div>

        <div class="content">
            <p>Xin chào <strong>{{candidateName}}</strong>,</p>

            <p>Cảm ơn bạn đã quan tâm đến vị trí <strong>{{position}}</strong> tại công ty chúng tôi và dành thời gian tham gia quá trình tuyển dụng.</p>

            <div class="message-box">
                <p>Sau khi xem xét kỹ lưỡng, chúng tôi quyết định tiếp tục với ứng viên khác phù hợp hơn với yêu cầu hiện tại.</p>
            </div>

            <p>Tuy nhiên, chúng tôi rất ấn tượng với hồ sơ của bạn và khuyến khích bạn ứng tuyển cho các vị trí khác trong tương lai.</p>

            <p>Chúng tôi sẽ lưu hồ sơ của bạn trong <strong>6 tháng</strong> để xem xét cho các cơ hội phù hợp.</p>

            <p>Chúc bạn thành công trong việc tìm kiếm cơ hội nghề nghiệp!</p>
        </div>

        <div class="footer">
            <p><strong>{{hrName}}</strong><br>
            Phòng Nhân sự - CÔNG TY TNHH KIÊN THÀNH TÍN<br>
            📧 nhansu@kienthanhtin.com | 📞 0123456789</p>
        </div>
    </div>
</body>
</html>',
    '["candidateName", "position", "hrName"]',
    'recruitment',
    'Template cho email từ chối ứng viên (status REJECT)',
    true,
    NOW(),
    NOW()
);

-- 4. TEMPLATE APPLICATION RECEIVED (cho status PENDING)
INSERT INTO email_templates (
    template_name,
    code,
    subject_template,
    text_content,
    html_content,
    variables,
    category,
    description,
    isActive,
    created_at,
    updated_at
) VALUES (
    'Xác nhận nhận hồ sơ',
    'TEMPLATE_APPLICATION_RECEIVED',
    '✅ Xác nhận nhận hồ sơ - {{candidateName}} | {{position}} tại Kiên Thành Tín',
    'Xin chào {{candidateName}},

Cảm ơn bạn đã ứng tuyển vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN.

Chúng tôi đã nhận được hồ sơ của bạn và sẽ xem xét trong thời gian sớm nhất.

Quá trình xử lý:
- Xem xét hồ sơ: 3-5 ngày làm việc
- Thông báo kết quả sơ tuyển: trong vòng 1 tuần
- Phỏng vấn (nếu được chọn): tuần tiếp theo

Chúng tôi sẽ liên hệ với bạn trong thời gian sớm nhất.

Trân trọng,
{{hrName}}
Phòng Nhân sự - Kiên Thành Tín',
    '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
        .timeline { background: #e8f5e8; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>✅ Xác nhận nhận hồ sơ</h1>
            <p>CÔNG TY TNHH KIÊN THÀNH TÍN</p>
        </div>

        <div class="content">
            <p>Xin chào <strong>{{candidateName}}</strong>,</p>

            <p>Cảm ơn bạn đã ứng tuyển vị trí <strong>{{position}}</strong> tại công ty chúng tôi.</p>

            <p>Chúng tôi đã nhận được hồ sơ của bạn và sẽ xem xét trong thời gian sớm nhất.</p>

            <div class="timeline">
                <h3>📅 Quá trình xử lý</h3>
                <ul>
                    <li><strong>Xem xét hồ sơ:</strong> 3-5 ngày làm việc</li>
                    <li><strong>Thông báo kết quả sơ tuyển:</strong> trong vòng 1 tuần</li>
                    <li><strong>Phỏng vấn (nếu được chọn):</strong> tuần tiếp theo</li>
                </ul>
            </div>

            <p>Chúng tôi sẽ liên hệ với bạn trong thời gian sớm nhất.</p>
        </div>

        <div class="footer">
            <p><strong>{{hrName}}</strong><br>
            Phòng Nhân sự - CÔNG TY TNHH KIÊN THÀNH TÍN<br>
            📧 nhansu@kienthanhtin.com | 📞 0123456789</p>
        </div>
    </div>
</body>
</html>',
    '["candidateName", "position", "hrName"]',
    'recruitment',
    'Template cho email xác nhận nhận hồ sơ (status PENDING)',
    true,
    NOW(),
    NOW()
);

-- Kiểm tra kết quả
SELECT '=== EMAIL TEMPLATES ĐÃ TẠO ===' as result;
SELECT
    template_name,
    code,
    subject_template,
    category,
    isActive,
    created_at
FROM email_templates
WHERE code IN ('TEMPLATE_JOB_OFFER', 'TEMPLATE_INTERVIEW_INVITATION', 'TEMPLATE_POLITE_REJECTION', 'TEMPLATE_APPLICATION_RECEIVED')
ORDER BY code;
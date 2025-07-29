-- =============================================================================
-- SCHEMA THIẾT KẾ CHO HỆ THỐNG PHỎNG VẤN NHIỀU VÒNG
-- =============================================================================

-- 1. Tạo bảng interview_rounds để quản lý thông tin từng vòng phỏng vấn
CREATE TABLE IF NOT EXISTS interview_rounds (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL CHECK (round_number >= 1 AND round_number <= 3),
    round_type VARCHAR(50) NOT NULL, -- 'SCREENING', 'TECHNICAL', 'FINAL', 'HR'
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'SCHEDULED', 'COMPLETED', 'PASSED', 'FAILED', 'CANCELLED'
    interviewer VARCHAR(255),
    interview_date TIMESTAMPTZ,
    interview_location TEXT,
    interview_type VARCHAR(50), -- 'ONLINE', 'OFFLINE', 'PHONE'
    duration_minutes INTEGER DEFAULT 60,
    feedback TEXT,
    score INTEGER CHECK (score >= 1 AND score <= 10),
    notes TEXT,
    scheduled_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index cho performance
CREATE INDEX IF NOT EXISTS idx_interview_rounds_application_id ON interview_rounds(application_id);
CREATE INDEX IF NOT EXISTS idx_interview_rounds_round_number ON interview_rounds(round_number);
CREATE INDEX IF NOT EXISTS idx_interview_rounds_status ON interview_rounds(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_rounds_app_round ON interview_rounds(application_id, round_number);

-- 2. Cập nhật bảng applications thêm field current_interview_round
ALTER TABLE applications 
ADD COLUMN IF NOT EXISTS current_interview_round INTEGER DEFAULT 0 CHECK (current_interview_round >= 0 AND current_interview_round <= 3);

-- Index cho field mới
CREATE INDEX IF NOT EXISTS idx_applications_current_round ON applications(current_interview_round);

-- 3. Tạo function để tự động cập nhật current_interview_round
CREATE OR REPLACE FUNCTION update_current_interview_round()
RETURNS TRIGGER AS $$
BEGIN
    -- Khi một vòng phỏng vấn PASSED, tăng current_interview_round lên 1
    IF NEW.status = 'PASSED' AND (OLD.status IS NULL OR OLD.status != 'PASSED') THEN
        UPDATE applications 
        SET 
            current_interview_round = NEW.round_number,
            updated_at = NOW()
        WHERE id = NEW.application_id;
        
        -- Tự động tạo vòng phỏng vấn tiếp theo nếu chưa có
        IF NEW.round_number < 3 THEN
            INSERT INTO interview_rounds (
                application_id, 
                round_number, 
                round_type, 
                status
            ) VALUES (
                NEW.application_id,
                NEW.round_number + 1,
                CASE 
                    WHEN NEW.round_number + 1 = 1 THEN 'SCREENING'
                    WHEN NEW.round_number + 1 = 2 THEN 'TECHNICAL' 
                    WHEN NEW.round_number + 1 = 3 THEN 'FINAL'
                END,
                'PENDING'
            ) ON CONFLICT (application_id, round_number) DO NOTHING;
        ELSE
            -- Nếu đã hoàn thành vòng 3, cập nhật status ứng viên thành ACCEPT
            UPDATE applications 
            SET 
                status = 'ACCEPT',
                updated_at = NOW()
            WHERE id = NEW.application_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Tạo trigger
DROP TRIGGER IF EXISTS trigger_update_current_interview_round ON interview_rounds;
CREATE TRIGGER trigger_update_current_interview_round
    AFTER UPDATE ON interview_rounds
    FOR EACH ROW
    EXECUTE FUNCTION update_current_interview_round();

-- 4. Thêm email templates cho từng vòng phỏng vấn
INSERT INTO email_templates (template_code, template_name, subject_template, body_template, is_active, variables) VALUES 
('TEMPLATE_INTERVIEW_ROUND_1', 'Thư mời phỏng vấn vòng 1', 
'Thư mời phỏng vấn vòng 1 - {{position}} - {{candidateTitle}} {{candidateName}}',
'Kính chào {{candidateTitle}} {{candidateName}},

Cảm ơn {{candidateTitle}} đã ứng tuyển vào vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN.

Sau khi xem xét hồ sơ, chúng tôi rất vui mừng được mời {{candidateTitle}} tham gia vòng phỏng vấn đầu tiên với các thông tin sau:

📅 THÔNG TIN PHỎNG VẤN VÒNG 1:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}}
• Thời lượng: Khoảng 45-60 phút
• Hình thức: Phỏng vấn trực tiếp/Online

🎯 NỘI DUNG PHỎNG VẤN:
• Tìm hiểu về bản thân và kinh nghiệm làm việc
• Thảo luận về vị trí công việc và kỳ vọng
• Giới thiệu về công ty và văn hóa làm việc

📋 LƯU Ý:
• Vui lòng xác nhận tham gia qua email hoặc điện thoại
• Mang theo CV bản in và các giấy tờ liên quan
• Liên hệ {{contactPerson}} - {{contactPhone}} nếu cần hỗ trợ

Chúng tôi rất mong được gặp {{candidateTitle}} trong buổi phỏng vấn sắp tới.

Trân trọng,
{{hrManagerName}}
{{companyName}}
📧 {{companyEmail}} | ☎️ {{companyPhone}}', true, 
'{"candidateName": "Tên ứng viên", "candidateTitle": "Anh/Chị", "position": "Vị trí", "interviewDate": "Ngày phỏng vấn", "interviewTime": "Giờ phỏng vấn", "interviewLocation": "Địa điểm", "interviewer": "Người phỏng vấn", "contactPerson": "Người liên hệ", "contactPhone": "Số điện thoại", "hrManagerName": "Tên HR", "companyName": "Tên công ty", "companyEmail": "Email công ty", "companyPhone": "Điện thoại công ty"}'),

('TEMPLATE_INTERVIEW_ROUND_2', 'Thư mời phỏng vấn vòng 2', 
'Chúc mừng! Thư mời phỏng vấn vòng 2 - {{position}} - {{candidateTitle}} {{candidateName}}',
'Kính chào {{candidateTitle}} {{candidateName}},

🎉 Chúc mừng {{candidateTitle}} đã vượt qua vòng phỏng vấn đầu tiên một cách xuất sắc!

Chúng tôi rất ấn tượng với những chia sẻ của {{candidateTitle}} và muốn mời {{candidateTitle}} tham gia vòng phỏng vấn thứ 2 - vòng phỏng vấn chuyên môn sâu hơn:

📅 THÔNG TIN PHỎNG VẤN VÒNG 2:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}}
• Thời lượng: Khoảng 90 phút
• Hình thức: Phỏng vấn chuyên môn + Thực hành

🎯 NỘI DUNG PHỎNG VẤN:
• Đánh giá kỹ năng chuyên môn và kinh nghiệm thực tế
• Bài test/case study liên quan đến công việc
• Thảo luận về giải pháp và phương pháp làm việc
• Tương tác với team leader/đồng nghiệp tương lai

📋 CHUẨN BỊ:
• Xem lại các dự án đã thực hiện
• Chuẩn bị câu hỏi về team và môi trường làm việc
• Mang laptop cá nhân nếu cần thiết
• Liên hệ {{contactPerson}} - {{contactPhone}} nếu cần hỗ trợ

Chúc {{candidateTitle}} chuẩn bị tốt và thành công trong vòng phỏng vấn này!

Trân trọng,
{{hrManagerName}}
{{companyName}}
📧 {{companyEmail}} | ☎️ {{companyPhone}}', true,
'{"candidateName": "Tên ứng viên", "candidateTitle": "Anh/Chị", "position": "Vị trí", "interviewDate": "Ngày phỏng vấn", "interviewTime": "Giờ phỏng vấn", "interviewLocation": "Địa điểm", "interviewer": "Người phỏng vấn", "contactPerson": "Người liên hệ", "contactPhone": "Số điện thoại", "hrManagerName": "Tên HR", "companyName": "Tên công ty", "companyEmail": "Email công ty", "companyPhone": "Điện thoại công ty"}'),

('TEMPLATE_INTERVIEW_ROUND_3', 'Thư mời phỏng vấn vòng 3 - Cuối cùng', 
'Xuất sắc! Thư mời phỏng vấn vòng cuối - {{position}} - {{candidateTitle}} {{candidateName}}',
'Kính chào {{candidateTitle}} {{candidateName}},

🌟 Xuất sắc! {{candidateTitle}} đã vượt qua 2 vòng phỏng vấn đầu tiên một cách tuyệt vời!

Chúng tôi rất ấn tượng với năng lực và tiềm năng của {{candidateTitle}}. Đây là lời mời tham gia vòng phỏng vấn cuối cùng với Ban Giám đốc:

📅 THÔNG TIN PHỎNG VẤN VÒNG CUỐI:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}} - Ban Giám đốc
• Thời lượng: Khoảng 45-60 phút
• Hình thức: Phỏng vấn trực tiếp với lãnh đạo

🎯 NỘI DUNG PHỎNG VẤN:
• Trao đổi về tầm nhìn, định hướng phát triển
• Thảo luận về văn hóa công ty và giá trị cốt lõi
• Chia sẻ về kế hoạch nghề nghiệp dài hạn
• Thỏa thuận về điều kiện làm việc và lương thưởng

💼 THÔNG TIN BỔ SUNG:
• Đây là vòng phỏng vấn cuối cùng trong quy trình
• Kết quả sẽ được thông báo trong vòng 2-3 ngày làm việc
• Chuẩn bị các câu hỏi về công ty và định hướng phát triển

📋 LƯU Ý QUAN TRỌNG:
• Dress code: Smart casual/Formal
• Đúng giờ và chuẩn bị tinh thần thoải mái
• Liên hệ {{contactPerson}} - {{contactPhone}} nếu cần hỗ trợ

Chúng tôi rất mong được chào đón {{candidateTitle}} gia nhập đại gia đình KIÊN THÀNH TÍN!

Chúc {{candidateTitle}} thành công!

Trân trọng,
{{hrManagerName}}
{{companyName}}
📧 {{companyEmail}} | ☎️ {{companyPhone}}', true,
'{"candidateName": "Tên ứng viên", "candidateTitle": "Anh/Chị", "position": "Vị trí", "interviewDate": "Ngày phỏng vấn", "interviewTime": "Giờ phỏng vấn", "interviewLocation": "Địa điểm", "interviewer": "Người phỏng vấn", "contactPerson": "Người liên hệ", "contactPhone": "Số điện thoại", "hrManagerName": "Tên HR", "companyName": "Tên công ty", "companyEmail": "Email công ty", "companyPhone": "Điện thoại công ty"}'),

-- Templates cho tạo tài khoản và reset mật khẩu
('TEMPLATE_ACCOUNT_CREATION', 'Thư chào mừng - Tạo tài khoản', 
'Chào mừng bạn đến với {{companyName}} - Thông tin tài khoản',
'Kính chào {{candidateTitle}} {{candidateName}},

🎉 Chào mừng {{candidateTitle}} đã chính thức gia nhập đại gia đình {{companyName}}!

Chúng tôi đã tạo tài khoản hệ thống cho {{candidateTitle}} với thông tin sau:

👤 THÔNG TIN TÀI KHOẢN:
• Email đăng nhập: {{userEmail}}
• Mật khẩu tạm thời: {{temporaryPassword}}
• Liên kết đăng nhập: {{loginUrl}}

🔐 BẢO MẬT TÀI KHOẢN:
• Vui lòng đổi mật khẩu ngay sau lần đăng nhập đầu tiên
• Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường và số
• Không chia sẻ thông tin tài khoản với người khác

📋 HƯỚNG DẪN SỬ DỤNG:
1. Truy cập {{loginUrl}}
2. Đăng nhập với email và mật khẩu tạm thời
3. Cập nhật mật khẩu mới theo hướng dẫn
4. Hoàn thiện thông tin cá nhân trong hệ thống

🆘 HỖ TRỢ:
• Hotline IT: {{itSupportPhone}}
• Email hỗ trợ: {{itSupportEmail}}
• Thời gian hỗ trợ: 8:00 - 17:30 (T2-T6)

Một lần nữa, chào mừng {{candidateTitle}} đến với {{companyName}}!

Trân trọng,
Phòng IT
{{companyName}}
📧 {{companyEmail}} | ☎️ {{companyPhone}}', true,
'{"candidateName": "Tên nhân viên", "candidateTitle": "Anh/Chị", "userEmail": "Email đăng nhập", "temporaryPassword": "Mật khẩu tạm", "loginUrl": "Link đăng nhập", "companyName": "Tên công ty", "companyEmail": "Email công ty", "companyPhone": "Điện thoại công ty", "itSupportPhone": "Hotline IT", "itSupportEmail": "Email hỗ trợ IT"}'),

('TEMPLATE_PASSWORD_RESET', 'Yêu cầu đặt lại mật khẩu', 
'Đặt lại mật khẩu cho tài khoản {{userEmail}}',
'Kính chào {{candidateTitle}} {{candidateName}},

Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản {{userEmail}}.

🔐 THÔNG TIN ĐẶT LẠI MẬT KHẨU:
• Liên kết đặt lại: {{resetUrl}}
• Mã xác thực: {{resetCode}}
• Thời gian hết hạn: {{expiryTime}}

📋 HƯỚNG DẪN:
1. Click vào liên kết đặt lại mật khẩu ở trên
2. Nhập mã xác thực: {{resetCode}}
3. Tạo mật khẩu mới (ít nhất 8 ký tự, có chữ hoa, thường và số)
4. Xác nhận và lưu mật khẩu mới

⚠️ LƯU Ý BẢO MẬT:
• Liên kết này chỉ có hiệu lực trong {{validDuration}}
• Nếu không phải bạn yêu cầu, vui lòng bỏ qua email này
• Không chia sẻ mã xác thực với bất kỳ ai

🆘 HỖ TRỢ:
• Nếu gặp khó khăn, liên hệ IT Support
• Hotline: {{itSupportPhone}}
• Email: {{itSupportEmail}}

Trân trọng,
Phòng IT
{{companyName}}
📧 {{companyEmail}} | ☎️ {{companyPhone}}', true,
'{"candidateName": "Tên người dùng", "candidateTitle": "Anh/Chị", "userEmail": "Email tài khoản", "resetUrl": "Link reset", "resetCode": "Mã xác thực", "expiryTime": "Thời gian hết hạn", "validDuration": "Thời gian hiệu lực", "companyName": "Tên công ty", "companyEmail": "Email công ty", "companyPhone": "Điện thoại công ty", "itSupportPhone": "Hotline IT", "itSupportEmail": "Email hỗ trợ IT"}')

ON CONFLICT (template_code) DO UPDATE SET
    template_name = EXCLUDED.template_name,
    subject_template = EXCLUDED.subject_template,
    body_template = EXCLUDED.body_template,
    updated_at = NOW();

-- 5. Cập nhật bảng application_status_options để hỗ trợ round-based status  
INSERT INTO application_status_options (code, label, description, template_code, sort_order, is_active) VALUES 
('INTERVIEW_ROUND_1', 'Phỏng vấn vòng 1', 'Mời phỏng vấn vòng đầu tiên', 'TEMPLATE_INTERVIEW_ROUND_1', 15, true),
('INTERVIEW_ROUND_2', 'Phỏng vấn vòng 2', 'Mời phỏng vấn vòng hai', 'TEMPLATE_INTERVIEW_ROUND_2', 16, true),
('INTERVIEW_ROUND_3', 'Phỏng vấn vòng 3', 'Mời phỏng vấn vòng cuối', 'TEMPLATE_INTERVIEW_ROUND_3', 17, true)
ON CONFLICT (code) DO UPDATE SET
    label = EXCLUDED.label,
    description = EXCLUDED.description,
    template_code = EXCLUDED.template_code,
    updated_at = NOW();

-- 6. Function helper để tự động tạo interview rounds khi application được tạo
CREATE OR REPLACE FUNCTION create_initial_interview_round()
RETURNS TRIGGER AS $$
BEGIN
    -- Tự động tạo vòng phỏng vấn đầu tiên khi status = INTERVIEW
    IF NEW.status = 'INTERVIEW' AND (OLD.status IS NULL OR OLD.status != 'INTERVIEW') THEN
        INSERT INTO interview_rounds (
            application_id,
            round_number,
            round_type,
            status
        ) VALUES (
            NEW.id,
            1,
            'SCREENING',
            'PENDING'
        ) ON CONFLICT (application_id, round_number) DO NOTHING;
        
        -- Cập nhật current_interview_round = 1
        NEW.current_interview_round = 1;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Tạo trigger
DROP TRIGGER IF EXISTS trigger_create_initial_interview_round ON applications;
CREATE TRIGGER trigger_create_initial_interview_round
    BEFORE UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION create_initial_interview_round();

-- 7. View để dễ dàng query thông tin phỏng vấn
CREATE OR REPLACE VIEW interview_rounds_detailed AS
SELECT 
    ir.*,
    a.candidate_id,
    a.position,
    a.department,
    a.status as application_status,
    a.current_interview_round,
    c.full_name as candidate_name,
    c.email as candidate_email,
    c.phone as candidate_phone
FROM interview_rounds ir
JOIN applications a ON ir.application_id = a.id
JOIN candidates c ON a.candidate_id = c.id
ORDER BY ir.application_id, ir.round_number;

-- 8. Function để get template code dựa trên round number
CREATE OR REPLACE FUNCTION get_interview_template_code(round_num INTEGER)
RETURNS VARCHAR AS $$
BEGIN
    RETURN CASE 
        WHEN round_num = 1 THEN 'TEMPLATE_INTERVIEW_ROUND_1'
        WHEN round_num = 2 THEN 'TEMPLATE_INTERVIEW_ROUND_2'  
        WHEN round_num = 3 THEN 'TEMPLATE_INTERVIEW_ROUND_3'
        ELSE 'TEMPLATE_INTERVIEW_INVITATION'
    END;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE interview_rounds IS 'Bảng quản lý thông tin từng vòng phỏng vấn';
COMMENT ON COLUMN applications.current_interview_round IS 'Vòng phỏng vấn hiện tại (0=chưa bắt đầu, 1-3=đang/đã ở vòng nào)';
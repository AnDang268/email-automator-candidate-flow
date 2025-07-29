-- =============================================================================
-- SCHEMA PHỎNG VẤN NHIỀU VÒNG - TƯƠNG THÍCH VỚI LUỒNG HIỆN TẠI
-- =============================================================================
-- Thiết kế này giữ nguyên 4 status chính: PENDING, INTERVIEW, ACCEPT, REJECT
-- Thêm chi tiết phỏng vấn nhiều vòng thông qua bảng riêng biệt

-- 1. Tạo bảng interview_rounds để quản lý chi tiết từng vòng phỏng vấn
CREATE TABLE IF NOT EXISTS interview_rounds (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL CHECK (round_number >= 1 AND round_number <= 3),
    round_type VARCHAR(50) NOT NULL DEFAULT 'GENERAL', -- 'SCREENING', 'TECHNICAL', 'FINAL', 'HR', 'GENERAL'
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'SCHEDULED', 'COMPLETED', 'PASSED', 'FAILED', 'CANCELLED'
    interviewer VARCHAR(255),
    interview_date TIMESTAMPTZ,
    interview_location TEXT,
    interview_type VARCHAR(50), -- 'ONLINE', 'OFFLINE', 'PHONE'
    duration_minutes INTEGER DEFAULT 60,
    feedback TEXT,
    score INTEGER CHECK (score >= 1 AND score <= 10),
    notes TEXT,
    scheduled_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index cho performance
CREATE INDEX IF NOT EXISTS idx_interview_rounds_application_id ON interview_rounds(application_id);
CREATE INDEX IF NOT EXISTS idx_interview_rounds_round_number ON interview_rounds(round_number);
CREATE INDEX IF NOT EXISTS idx_interview_rounds_status ON interview_rounds(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_rounds_app_round ON interview_rounds(application_id, round_number);

-- 2. Thêm cột metadata cho applications (không ảnh hưởng UI hiện tại)
ALTER TABLE applications 
ADD COLUMN IF NOT EXISTS interview_metadata JSONB DEFAULT '{}';

-- Index cho jsonb search
CREATE INDEX IF NOT EXISTS idx_applications_interview_metadata ON applications USING gin(interview_metadata);

-- 3. Functions để quản lý interview rounds

-- Function tạo interview round đầu tiên khi status = INTERVIEW
CREATE OR REPLACE FUNCTION create_first_interview_round()
RETURNS TRIGGER AS $$
BEGIN
    -- Chỉ tạo khi status thay đổi thành INTERVIEW và chưa có interview rounds
    IF NEW.status = 'INTERVIEW' AND (OLD.status IS NULL OR OLD.status != 'INTERVIEW') THEN
        -- Kiểm tra xem đã có interview rounds chưa
        IF NOT EXISTS (SELECT 1 FROM interview_rounds WHERE application_id = NEW.id) THEN
            -- Tạo vòng phỏng vấn đầu tiên
            INSERT INTO interview_rounds (
                application_id,
                round_number,
                round_type,
                status,
                interviewer,
                interview_date,
                interview_location,
                interview_type
            ) VALUES (
                NEW.id,
                1,
                'SCREENING',
                'SCHEDULED',
                NEW.interviewer,
                NEW.interview_date,
                NEW.interview_location,
                NEW.interview_type
            );
            
            -- Cập nhật metadata
            NEW.interview_metadata = jsonb_set(
                COALESCE(NEW.interview_metadata, '{}'),
                '{current_round}',
                '1'
            );
            NEW.interview_metadata = jsonb_set(
                NEW.interview_metadata,
                '{total_rounds}',
                '1'
            );
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger tự động tạo interview round
DROP TRIGGER IF EXISTS trigger_create_first_interview_round ON applications;
CREATE TRIGGER trigger_create_first_interview_round
    BEFORE UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION create_first_interview_round();

-- Function xử lý khi hoàn thành một vòng phỏng vấn
CREATE OR REPLACE FUNCTION handle_interview_round_completion()
RETURNS TRIGGER AS $$
DECLARE
    app_record RECORD;
    max_rounds INTEGER := 3;
    current_round INTEGER;
    next_round INTEGER;
BEGIN
    -- Chỉ xử lý khi status thay đổi thành PASSED
    IF NEW.status = 'PASSED' AND (OLD.status IS NULL OR OLD.status != 'PASSED') THEN
        
        -- Lấy thông tin application
        SELECT * INTO app_record FROM applications WHERE id = NEW.application_id;
        
        current_round := NEW.round_number;
        next_round := current_round + 1;
        
        -- Cập nhật metadata của application
        UPDATE applications 
        SET 
            interview_metadata = jsonb_set(
                COALESCE(interview_metadata, '{}'),
                '{current_round}',
                to_jsonb(current_round)
            ),
            interview_metadata = jsonb_set(
                interview_metadata,
                '{completed_rounds}',
                to_jsonb(
                    COALESCE((interview_metadata->>'completed_rounds')::INTEGER, 0) + 1
                )
            ),
            interview_metadata = jsonb_set(
                interview_metadata,
                '{last_round_completed_at}',
                to_jsonb(NEW.completed_at::TEXT)
            ),
            updated_at = NOW()
        WHERE id = NEW.application_id;
        
        -- Nếu chưa đến vòng cuối, tạo vòng tiếp theo
        IF current_round < max_rounds THEN
            INSERT INTO interview_rounds (
                application_id,
                round_number,
                round_type,
                status
            ) VALUES (
                NEW.application_id,
                next_round,
                CASE 
                    WHEN next_round = 2 THEN 'TECHNICAL'
                    WHEN next_round = 3 THEN 'FINAL'
                    ELSE 'GENERAL'
                END,
                'PENDING'
            );
            
            -- Cập nhật total_rounds trong metadata
            UPDATE applications 
            SET interview_metadata = jsonb_set(
                interview_metadata,
                '{total_rounds}',
                to_jsonb(next_round)
            )
            WHERE id = NEW.application_id;
            
        ELSE
            -- Đã hoàn thành tất cả vòng phỏng vấn
            -- Có thể tự động chuyển status thành ACCEPT hoặc để HR quyết định
            UPDATE applications 
            SET 
                interview_metadata = jsonb_set(
                    interview_metadata,
                    '{all_rounds_completed}',
                    'true'
                ),
                interview_metadata = jsonb_set(
                    interview_metadata,
                    '{ready_for_final_decision}',
                    'true'
                )
            WHERE id = NEW.application_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger xử lý hoàn thành vòng phỏng vấn
DROP TRIGGER IF EXISTS trigger_handle_interview_round_completion ON interview_rounds;
CREATE TRIGGER trigger_handle_interview_round_completion
    AFTER UPDATE ON interview_rounds
    FOR EACH ROW
    EXECUTE FUNCTION handle_interview_round_completion();

-- 4. View để dễ dàng query thông tin phỏng vấn chi tiết
CREATE OR REPLACE VIEW applications_with_interview_details AS
SELECT 
    a.*,
    a.interview_metadata->>'current_round' as current_round,
    a.interview_metadata->>'total_rounds' as total_rounds,
    a.interview_metadata->>'completed_rounds' as completed_rounds,
    (a.interview_metadata->>'all_rounds_completed')::BOOLEAN as all_rounds_completed,
    (a.interview_metadata->>'ready_for_final_decision')::BOOLEAN as ready_for_final_decision,
    c.full_name as candidate_name,
    c.email as candidate_email,
    c.phone as candidate_phone,
    -- Thông tin vòng phỏng vấn hiện tại
    ir_current.round_number as current_round_number,
    ir_current.round_type as current_round_type,
    ir_current.status as current_round_status,
    ir_current.interviewer as current_round_interviewer,
    ir_current.interview_date as current_round_date,
    ir_current.feedback as current_round_feedback,
    ir_current.score as current_round_score,
    -- Số vòng phỏng vấn đã hoàn thành
    (SELECT COUNT(*) FROM interview_rounds ir WHERE ir.application_id = a.id AND ir.status = 'PASSED') as rounds_passed,
    (SELECT COUNT(*) FROM interview_rounds ir WHERE ir.application_id = a.id) as rounds_total
FROM applications a
LEFT JOIN candidates c ON a.candidate_id = c.id
LEFT JOIN interview_rounds ir_current ON (
    a.id = ir_current.application_id 
    AND ir_current.round_number = COALESCE((a.interview_metadata->>'current_round')::INTEGER, 1)
)
ORDER BY a.created_at DESC;

-- 5. Functions tiện ích

-- Function lấy template code dựa trên round hiện tại
CREATE OR REPLACE FUNCTION get_interview_round_template_code(app_id UUID)
RETURNS VARCHAR AS $$
DECLARE
    current_round INTEGER;
    app_status VARCHAR;
BEGIN
    -- Lấy thông tin application
    SELECT 
        status,
        COALESCE((interview_metadata->>'current_round')::INTEGER, 1)
    INTO app_status, current_round
    FROM applications 
    WHERE id = app_id;
    
    -- Nếu không phải status INTERVIEW, dùng template cũ
    IF app_status != 'INTERVIEW' THEN
        RETURN CASE 
            WHEN app_status = 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
            WHEN app_status = 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
            ELSE 'TEMPLATE_INTERVIEW_INVITATION'
        END;
    END IF;
    
    -- Dựa trên vòng phỏng vấn hiện tại
    RETURN CASE 
        WHEN current_round = 1 THEN 'TEMPLATE_INTERVIEW_ROUND_1'
        WHEN current_round = 2 THEN 'TEMPLATE_INTERVIEW_ROUND_2'  
        WHEN current_round = 3 THEN 'TEMPLATE_INTERVIEW_ROUND_3'
        ELSE 'TEMPLATE_INTERVIEW_INVITATION'
    END;
END;
$$ LANGUAGE plpgsql;

-- Function lấy thông tin interview round hiện tại
CREATE OR REPLACE FUNCTION get_current_interview_round(app_id UUID)
RETURNS TABLE(
    round_number INTEGER,
    round_type VARCHAR,
    status VARCHAR,
    interviewer VARCHAR,
    interview_date TIMESTAMPTZ,
    interview_location TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ir.round_number,
        ir.round_type,
        ir.status,
        ir.interviewer,
        ir.interview_date,
        ir.interview_location
    FROM interview_rounds ir
    JOIN applications a ON ir.application_id = a.id
    WHERE a.id = app_id
    AND ir.round_number = COALESCE((a.interview_metadata->>'current_round')::INTEGER, 1)
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- 6. Cập nhật email templates (giữ nguyên các template cũ để tương thích)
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

-- Templates cho tạo tài khoản và reset mật khẩu (giữ nguyên)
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

-- 7. Comment cho documentation
COMMENT ON TABLE interview_rounds IS 'Bảng quản lý chi tiết từng vòng phỏng vấn - không ảnh hưởng status chính của applications';
COMMENT ON COLUMN applications.interview_metadata IS 'Metadata JSON cho thông tin phỏng vấn nhiều vòng';
COMMENT ON VIEW applications_with_interview_details IS 'View kết hợp thông tin applications với chi tiết phỏng vấn nhiều vòng';

-- 8. Sample data để test (có thể xóa sau khi triển khai)
-- INSERT INTO interview_rounds (application_id, round_number, round_type, status) 
-- VALUES 
-- ('existing-app-uuid', 1, 'SCREENING', 'COMPLETED'),
-- ('existing-app-uuid', 2, 'TECHNICAL', 'PENDING');
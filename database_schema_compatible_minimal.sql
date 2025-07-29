-- =============================================================================
-- SCHEMA PHỎNG VẤN NHIỀU VÒNG - TƯƠNG THÍCH HOÀN TOÀN VỚI LUỒNG HIỆN TẠI
-- =============================================================================
-- Thiết kế này:
-- 1. GIỮ NGUYÊN 4 status chính: PENDING, INTERVIEW, ACCEPT, REJECT
-- 2. KHÔNG thay đổi UI hiện tại
-- 3. KHÔNG thay đổi CandidateService logic
-- 4. CHỈ bổ sung thêm tính năng phỏng vấn nhiều vòng "bên dưới"

-- 1. Tạo bảng interview_rounds để tracking chi tiết (không ảnh hưởng luồng chính)
CREATE TABLE IF NOT EXISTS interview_rounds (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL CHECK (round_number >= 1 AND round_number <= 3),
    round_type VARCHAR(50) NOT NULL DEFAULT 'GENERAL', 
    -- 'SCREENING' (vòng 1), 'TECHNICAL' (vòng 2), 'FINAL' (vòng 3)
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', 
    -- 'PENDING', 'SCHEDULED', 'COMPLETED', 'PASSED', 'FAILED', 'CANCELLED'
    
    -- Sử dụng lại các field từ applications table
    interviewer VARCHAR(255),
    interview_date TIMESTAMPTZ,
    interview_location TEXT,
    interview_type VARCHAR(50),
    
    -- Thêm field riêng cho interview rounds
    duration_minutes INTEGER DEFAULT 60,
    feedback TEXT,
    score INTEGER CHECK (score >= 1 AND score <= 10),
    round_notes TEXT, -- khác với applications.notes
    
    scheduled_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_interview_rounds_application_id ON interview_rounds(application_id);
CREATE INDEX IF NOT EXISTS idx_interview_rounds_round_number ON interview_rounds(round_number);
CREATE INDEX IF NOT EXISTS idx_interview_rounds_status ON interview_rounds(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_rounds_app_round ON interview_rounds(application_id, round_number);

-- 2. Thêm metadata column cho candidates (tận dụng bảng candidates)
ALTER TABLE candidates 
ADD COLUMN IF NOT EXISTS interview_metadata JSONB DEFAULT '{}';

-- Index cho JSONB
CREATE INDEX IF NOT EXISTS idx_candidates_interview_metadata ON candidates USING gin(interview_metadata);

-- 3. Function tự động sync dữ liệu khi status = INTERVIEW
CREATE OR REPLACE FUNCTION auto_create_interview_round()
RETURNS TRIGGER AS $$
DECLARE
    candidate_record RECORD;
    existing_rounds INTEGER;
    current_round INTEGER;
BEGIN
    -- CHỈ xử lý khi status = INTERVIEW
    IF NEW.status = 'INTERVIEW' AND (OLD.status IS NULL OR OLD.status != 'INTERVIEW') THEN
        
        -- Lấy thông tin candidate
        SELECT * INTO candidate_record FROM candidates WHERE id = NEW.candidate_id;
        
        -- Đếm số vòng đã có
        SELECT COUNT(*) INTO existing_rounds FROM interview_rounds WHERE application_id = NEW.id;
        
        -- Xác định vòng hiện tại từ metadata của candidate
        current_round := COALESCE((candidate_record.interview_metadata->>'current_round')::INTEGER, 1);
        
        -- Nếu chưa có interview rounds cho vòng hiện tại, tạo mới
        IF NOT EXISTS (
            SELECT 1 FROM interview_rounds 
            WHERE application_id = NEW.id AND round_number = current_round
        ) THEN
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
                current_round,
                CASE 
                    WHEN current_round = 1 THEN 'SCREENING'
                    WHEN current_round = 2 THEN 'TECHNICAL'
                    WHEN current_round = 3 THEN 'FINAL'
                    ELSE 'GENERAL'
                END,
                'SCHEDULED',
                NEW.interviewer,
                NEW.interview_date,
                NEW.interview_location,
                NEW.interview_type
            );
            
            -- Cập nhật metadata của candidate
            UPDATE candidates 
            SET 
                interview_metadata = jsonb_set(
                    COALESCE(interview_metadata, '{}'),
                    '{current_round}',
                    to_jsonb(current_round)
                ),
                interview_metadata = jsonb_set(
                    interview_metadata,
                    '{total_rounds_created}',
                    to_jsonb(current_round)
                ),
                interview_metadata = jsonb_set(
                    interview_metadata,
                    '{last_interview_scheduled}',
                    to_jsonb(NEW.interview_date::TEXT)
                ),
                updated_at = NOW()
            WHERE id = NEW.candidate_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger tự động tạo interview round (KHÔNG ảnh hưởng luồng hiện tại)
DROP TRIGGER IF EXISTS trigger_auto_create_interview_round ON applications;
CREATE TRIGGER trigger_auto_create_interview_round
    AFTER UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION auto_create_interview_round();

-- 4. Function xử lý chuyển vòng (OPTIONAL - chỉ kích hoạt khi cần)
CREATE OR REPLACE FUNCTION handle_interview_round_progression()
RETURNS TRIGGER AS $$
DECLARE
    candidate_record RECORD;
    app_record RECORD;
    next_round INTEGER;
BEGIN
    -- CHỈ xử lý khi round status = PASSED
    IF NEW.status = 'PASSED' AND (OLD.status IS NULL OR OLD.status != 'PASSED') THEN
        
        -- Lấy thông tin
        SELECT * INTO app_record FROM applications WHERE id = NEW.application_id;
        SELECT * INTO candidate_record FROM candidates WHERE id = app_record.candidate_id;
        
        next_round := NEW.round_number + 1;
        
        -- Cập nhật candidate metadata
        UPDATE candidates 
        SET 
            interview_metadata = jsonb_set(
                COALESCE(interview_metadata, '{}'),
                '{completed_rounds}',
                to_jsonb(
                    COALESCE((interview_metadata->>'completed_rounds')::INTEGER, 0) + 1
                )
            ),
            interview_metadata = jsonb_set(
                interview_metadata,
                '{last_round_passed}',
                to_jsonb(NEW.round_number)
            ),
            interview_metadata = jsonb_set(
                interview_metadata,
                '{last_round_completed_at}',
                to_jsonb(NOW()::TEXT)
            ),
            updated_at = NOW()
        WHERE id = app_record.candidate_id;
        
        -- Nếu chưa đến vòng cuối và muốn tự động tạo vòng tiếp theo
        IF next_round <= 3 THEN
            -- Cập nhật current_round cho candidate
            UPDATE candidates 
            SET 
                interview_metadata = jsonb_set(
                    interview_metadata,
                    '{current_round}',
                    to_jsonb(next_round)
                ),
                interview_metadata = jsonb_set(
                    interview_metadata,
                    '{ready_for_next_round}',
                    'true'
                )
            WHERE id = app_record.candidate_id;
            
        ELSE
            -- Hoàn thành tất cả vòng
            UPDATE candidates 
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
            WHERE id = app_record.candidate_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger cho round progression (DISABLED mặc định để không ảnh hưởng luồng)
-- DROP TRIGGER IF EXISTS trigger_handle_interview_round_progression ON interview_rounds;
-- CREATE TRIGGER trigger_handle_interview_round_progression
--     AFTER UPDATE ON interview_rounds
--     FOR EACH ROW
--     EXECUTE FUNCTION handle_interview_round_progression();

-- 5. View để dễ dàng query (KHÔNG thay đổi existing queries)
CREATE OR REPLACE VIEW candidates_interview_summary AS
SELECT 
    c.id as candidate_id,
    c.full_name,
    c.email,
    c.phone,
    c.interview_metadata,
    
    -- Thông tin interview rounds
    c.interview_metadata->>'current_round' as current_round,
    c.interview_metadata->>'completed_rounds' as completed_rounds,
    (c.interview_metadata->>'all_rounds_completed')::BOOLEAN as all_rounds_completed,
    (c.interview_metadata->>'ready_for_next_round')::BOOLEAN as ready_for_next_round,
    
    -- Application info (giữ nguyên cấu trúc hiện tại)
    a.id as application_id,
    a.status as application_status,
    a.position,
    a.department,
    a.interview_date,
    a.interviewer,
    a.interview_location,
    
    -- Interview rounds statistics
    (SELECT COUNT(*) FROM interview_rounds ir WHERE ir.application_id = a.id) as total_rounds,
    (SELECT COUNT(*) FROM interview_rounds ir WHERE ir.application_id = a.id AND ir.status = 'PASSED') as rounds_passed,
    (SELECT COUNT(*) FROM interview_rounds ir WHERE ir.application_id = a.id AND ir.status = 'COMPLETED') as rounds_completed
    
FROM candidates c
LEFT JOIN applications a ON c.id = a.candidate_id
WHERE a.id IS NOT NULL -- Chỉ lấy candidates có application
ORDER BY c.created_at DESC;

-- 6. Functions tiện ích (KHÔNG ảnh hưởng existing functions)

-- Function lấy template dựa trên round
CREATE OR REPLACE FUNCTION get_interview_template_for_candidate(candidate_id UUID)
RETURNS VARCHAR AS $$
DECLARE
    current_round INTEGER;
    app_status VARCHAR;
BEGIN
    -- Lấy thông tin từ candidate và application
    SELECT 
        a.status,
        COALESCE((c.interview_metadata->>'current_round')::INTEGER, 1)
    INTO app_status, current_round
    FROM candidates c
    LEFT JOIN applications a ON c.id = a.candidate_id
    WHERE c.id = candidate_id
    LIMIT 1;
    
    -- Nếu không phải INTERVIEW, dùng template cũ
    IF app_status != 'INTERVIEW' THEN
        RETURN CASE 
            WHEN app_status = 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
            WHEN app_status = 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
            ELSE 'TEMPLATE_INTERVIEW_INVITATION'
        END;
    END IF;
    
    -- Dựa trên vòng hiện tại
    RETURN CASE 
        WHEN current_round = 1 THEN 'TEMPLATE_INTERVIEW_ROUND_1'
        WHEN current_round = 2 THEN 'TEMPLATE_INTERVIEW_ROUND_2'
        WHEN current_round = 3 THEN 'TEMPLATE_INTERVIEW_ROUND_3'
        ELSE 'TEMPLATE_INTERVIEW_INVITATION' -- fallback
    END;
END;
$$ LANGUAGE plpgsql;

-- Function cập nhật round cho candidate (manual)
CREATE OR REPLACE FUNCTION advance_candidate_to_next_round(candidate_id UUID)
RETURNS JSONB AS $$
DECLARE
    current_round INTEGER;
    next_round INTEGER;
    result JSONB;
BEGIN
    -- Lấy round hiện tại
    SELECT COALESCE((interview_metadata->>'current_round')::INTEGER, 1)
    INTO current_round
    FROM candidates 
    WHERE id = candidate_id;
    
    next_round := current_round + 1;
    
    IF next_round > 3 THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Candidate has already completed all interview rounds'
        );
    END IF;
    
    -- Cập nhật candidate
    UPDATE candidates 
    SET 
        interview_metadata = jsonb_set(
            COALESCE(interview_metadata, '{}'),
            '{current_round}',
            to_jsonb(next_round)
        ),
        interview_metadata = jsonb_set(
            interview_metadata,
            '{advanced_at}',
            to_jsonb(NOW()::TEXT)
        ),
        updated_at = NOW()
    WHERE id = candidate_id;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Candidate advanced to round ' || next_round,
        'current_round', next_round
    );
END;
$$ LANGUAGE plpgsql;

-- 7. Thêm email templates mới (GIỮ NGUYÊN templates cũ)
INSERT INTO email_templates (template_code, template_name, subject_template, body_template, is_active, variables) VALUES 
('TEMPLATE_INTERVIEW_ROUND_1', 'Thư mời phỏng vấn vòng 1', 
'Thư mời phỏng vấn vòng 1 - {{position}} - {{candidateTitle}} {{candidateName}}',
'Kính chào {{candidateTitle}} {{candidateName}},

Cảm ơn {{candidateTitle}} đã ứng tuyển vào vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN.

Sau khi xem xét hồ sơ, chúng tôi rất vui mừng được mời {{candidateTitle}} tham gia vòng phỏng vấn đầu tiên:

📅 THÔNG TIN PHỎNG VẤN VÒNG 1:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}}
• Thời lượng: Khoảng 45-60 phút

🎯 NỘI DUNG: Tìm hiểu kinh nghiệm và thảo luận về vị trí công việc

📋 LƯU Ý: Mang theo CV và xác nhận tham gia qua email

Trân trọng,
{{hrManagerName}}
{{companyName}}
📧 {{companyEmail}} | ☎️ {{companyPhone}}', true, 
'{"candidateName": "Tên ứng viên", "candidateTitle": "Anh/Chị", "position": "Vị trí", "interviewDate": "Ngày PV", "interviewTime": "Giờ PV", "interviewLocation": "Địa điểm", "interviewer": "Người PV", "hrManagerName": "Tên HR", "companyName": "Tên công ty", "companyEmail": "Email", "companyPhone": "SĐT"}'),

('TEMPLATE_INTERVIEW_ROUND_2', 'Thư mời phỏng vấn vòng 2', 
'Chúc mừng! Thư mời phỏng vấn vòng 2 - {{position}} - {{candidateTitle}} {{candidateName}}',
'Kính chào {{candidateTitle}} {{candidateName}},

🎉 Chúc mừng {{candidateTitle}} đã vượt qua vòng phỏng vấn đầu tiên!

Chúng tôi mời {{candidateTitle}} tham gia vòng phỏng vấn thứ 2 - vòng phỏng vấn chuyên môn:

📅 THÔNG TIN PHỎNG VẤN VÒNG 2:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}}
• Thời lượng: Khoảng 90 phút

🎯 NỘI DUNG: Đánh giá kỹ năng chuyên môn và bài test thực hành

📋 CHUẨN BỊ: Xem lại dự án đã thực hiện và mang laptop nếu cần

Trân trọng,
{{hrManagerName}}
{{companyName}}', true,
'{"candidateName": "Tên ứng viên", "candidateTitle": "Anh/Chị", "position": "Vị trí", "interviewDate": "Ngày PV", "interviewTime": "Giờ PV", "interviewLocation": "Địa điểm", "interviewer": "Người PV", "hrManagerName": "Tên HR", "companyName": "Tên công ty"}'),

('TEMPLATE_INTERVIEW_ROUND_3', 'Thư mời phỏng vấn vòng 3 - Cuối cùng', 
'Xuất sắc! Thư mời phỏng vấn vòng cuối - {{position}} - {{candidateTitle}} {{candidateName}}',
'Kính chào {{candidateTitle}} {{candidateName}},

🌟 Xuất sắc! {{candidateTitle}} đã vượt qua 2 vòng phỏng vấn!

Đây là lời mời tham gia vòng phỏng vấn cuối cùng với Ban Giám đốc:

📅 THÔNG TIN PHỎNG VẤN VÒNG CUỐI:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}} - Ban Giám đốc
• Thời lượng: 45-60 phút

🎯 NỘI DUNG: Trao đổi tầm nhìn và thỏa thuận điều kiện làm việc

💼 LƯU Ý: Đây là vòng cuối, kết quả sẽ có trong 2-3 ngày

Chúc {{candidateTitle}} thành công!

Trân trọng,
{{hrManagerName}}
{{companyName}}', true,
'{"candidateName": "Tên ứng viên", "candidateTitle": "Anh/Chị", "position": "Vị trí", "interviewDate": "Ngày PV", "interviewTime": "Giờ PV", "interviewLocation": "Địa điểm", "interviewer": "Người PV", "hrManagerName": "Tên HR", "companyName": "Tên công ty"}')

ON CONFLICT (template_code) DO UPDATE SET
    template_name = EXCLUDED.template_name,
    subject_template = EXCLUDED.subject_template,
    body_template = EXCLUDED.body_template,
    updated_at = NOW();

-- 8. Comments
COMMENT ON TABLE interview_rounds IS 'Chi tiết vòng phỏng vấn - bổ sung cho luồng hiện tại, không thay đổi UI';
COMMENT ON COLUMN candidates.interview_metadata IS 'Metadata JSON cho tracking phỏng vấn nhiều vòng';
COMMENT ON VIEW candidates_interview_summary IS 'View tổng hợp thông tin phỏng vấn - không ảnh hưởng queries hiện tại';

-- 9. Sample usage (để test - có thể xóa)
/*
-- Test: Thiết lập candidate ở vòng 2
UPDATE candidates 
SET interview_metadata = '{"current_round": 2, "completed_rounds": 1}'
WHERE id = 'some-candidate-uuid';

-- Test: Advance candidate to next round
SELECT advance_candidate_to_next_round('some-candidate-uuid');

-- Test: Get template cho candidate
SELECT get_interview_template_for_candidate('some-candidate-uuid');
*/
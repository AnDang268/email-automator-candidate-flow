-- =============================================================================
-- SCHEMA PHỎNG VẤN THEO DEPARTMENT - TƯƠNG THÍCH HOÀN TOÀN
-- =============================================================================
-- Tận dụng:
-- ✅ Template INTERVIEW hiện tại làm base
-- ✅ Status INTERVIEW hiện tại
-- ✅ Không thay đổi luồng hiện tại
-- ✅ Thêm màn hình flow để quản lý

-- 1. Bảng cấu hình người phỏng vấn theo department và round
CREATE TABLE IF NOT EXISTS department_interviewers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    department VARCHAR(100) NOT NULL,
    round_number INTEGER NOT NULL CHECK (round_number >= 1 AND round_number <= 3),
    interviewer_name VARCHAR(255) NOT NULL,
    interviewer_title VARCHAR(100), -- 'HR Manager', 'Technical Lead', 'Director'
    interviewer_email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_dept_interviewers_dept ON department_interviewers(department);
CREATE INDEX IF NOT EXISTS idx_dept_interviewers_round ON department_interviewers(round_number);
CREATE INDEX IF NOT EXISTS idx_dept_interviewers_active ON department_interviewers(is_active);
CREATE UNIQUE INDEX IF NOT EXISTS idx_dept_interviewers_unique ON department_interviewers(department, round_number) WHERE is_active = true;

-- 2. Bảng theo dõi flow phỏng vấn (không ảnh hưởng luồng chính)
CREATE TABLE IF NOT EXISTS interview_flow_tracking (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    current_round INTEGER DEFAULT 1 CHECK (current_round >= 1 AND current_round <= 3),
    total_rounds INTEGER DEFAULT 3 CHECK (total_rounds >= 1 AND total_rounds <= 3),
    
    -- Round 1 info
    round1_interviewer VARCHAR(255),
    round1_status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, SCHEDULED, COMPLETED, PASSED, FAILED
    round1_scheduled_date TIMESTAMPTZ,
    round1_completed_date TIMESTAMPTZ,
    round1_notes TEXT,
    
    -- Round 2 info  
    round2_interviewer VARCHAR(255),
    round2_status VARCHAR(20) DEFAULT 'PENDING',
    round2_scheduled_date TIMESTAMPTZ,
    round2_completed_date TIMESTAMPTZ,
    round2_notes TEXT,
    
    -- Round 3 info
    round3_interviewer VARCHAR(255), 
    round3_status VARCHAR(20) DEFAULT 'PENDING',
    round3_scheduled_date TIMESTAMPTZ,
    round3_completed_date TIMESTAMPTZ,
    round3_notes TEXT,
    
    -- Meta
    flow_status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, COMPLETED, CANCELLED
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_interview_flow_app_id ON interview_flow_tracking(application_id);
CREATE INDEX IF NOT EXISTS idx_interview_flow_current_round ON interview_flow_tracking(current_round);
CREATE INDEX IF NOT EXISTS idx_interview_flow_status ON interview_flow_tracking(flow_status);

-- 3. Thêm cột interview_flow_metadata cho candidates (tận dụng bảng candidates)
ALTER TABLE candidates 
ADD COLUMN IF NOT EXISTS interview_flow_metadata JSONB DEFAULT '{}';

-- Index cho JSONB search
CREATE INDEX IF NOT EXISTS idx_candidates_interview_flow_metadata ON candidates USING gin(interview_flow_metadata);

-- 4. Function lấy interviewer cho department và round
CREATE OR REPLACE FUNCTION get_interviewer_for_department_round(dept_name VARCHAR, round_num INTEGER)
RETURNS TABLE(
    interviewer_name VARCHAR(255),
    interviewer_title VARCHAR(100),
    interviewer_email VARCHAR(255)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        di.interviewer_name,
        di.interviewer_title,
        di.interviewer_email
    FROM department_interviewers di
    WHERE di.department = dept_name 
      AND di.round_number = round_num
      AND di.is_active = true
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- 5. Function tự động tạo interview flow khi status = INTERVIEW (KHÔNG ảnh hưởng luồng cũ)
CREATE OR REPLACE FUNCTION auto_create_interview_flow()
RETURNS TRIGGER AS $$
DECLARE
    existing_flow_id UUID;
    dept_interviewer RECORD;
    candidate_record RECORD;
BEGIN
    -- CHỈ xử lý khi status = INTERVIEW
    IF NEW.status = 'INTERVIEW' AND (OLD.status IS NULL OR OLD.status != 'INTERVIEW') THEN
        
        -- Kiểm tra đã có flow chưa
        SELECT id INTO existing_flow_id 
        FROM interview_flow_tracking 
        WHERE application_id = NEW.id;
        
        -- Nếu chưa có flow, tạo mới
        IF existing_flow_id IS NULL THEN
            
            -- Lấy thông tin candidate
            SELECT * INTO candidate_record FROM candidates WHERE id = NEW.candidate_id;
            
            -- Lấy interviewer cho round 1 của department này
            SELECT * INTO dept_interviewer 
            FROM get_interviewer_for_department_round(NEW.department, 1);
            
            -- Tạo flow tracking record
            INSERT INTO interview_flow_tracking (
                application_id,
                current_round,
                round1_interviewer,
                round1_status,
                round1_scheduled_date
            ) VALUES (
                NEW.id,
                1,
                COALESCE(dept_interviewer.interviewer_name, NEW.interviewer, 'HR Team'),
                'SCHEDULED',
                NEW.interview_date
            );
            
            -- Cập nhật metadata của candidate
            UPDATE candidates 
            SET 
                interview_flow_metadata = jsonb_set(
                    COALESCE(interview_flow_metadata, '{}'),
                    '{current_round}',
                    '1'
                ),
                interview_flow_metadata = jsonb_set(
                    interview_flow_metadata,
                    '{department}',
                    to_jsonb(NEW.department)
                ),
                interview_flow_metadata = jsonb_set(
                    interview_flow_metadata,
                    '{flow_started_at}',
                    to_jsonb(NOW()::TEXT)
                ),
                interview_flow_metadata = jsonb_set(
                    interview_flow_metadata,
                    '{current_interviewer}',
                    to_jsonb(COALESCE(dept_interviewer.interviewer_name, NEW.interviewer, 'HR Team'))
                ),
                updated_at = NOW()
            WHERE id = NEW.candidate_id;
            
            -- Log
            RAISE NOTICE 'Created interview flow for application %, round 1 with interviewer: %', 
                NEW.id, COALESCE(dept_interviewer.interviewer_name, NEW.interviewer, 'HR Team');
        ELSE
            -- Nếu đã có flow, chỉ update thông tin round hiện tại
            UPDATE interview_flow_tracking 
            SET 
                round1_scheduled_date = COALESCE(round1_scheduled_date, NEW.interview_date),
                round1_interviewer = COALESCE(round1_interviewer, NEW.interviewer),
                updated_at = NOW()
            WHERE id = existing_flow_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger tự động tạo flow (KHÔNG ảnh hưởng luồng hiện tại)
DROP TRIGGER IF EXISTS trigger_auto_create_interview_flow ON applications;
CREATE TRIGGER trigger_auto_create_interview_flow
    AFTER UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION auto_create_interview_flow();

-- 6. Function advance to next round (cho màn hình flow)
CREATE OR REPLACE FUNCTION advance_interview_to_next_round(
    application_id_param UUID,
    current_round_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    flow_record RECORD;
    app_record RECORD;
    candidate_record RECORD;
    next_interviewer RECORD;
    next_round INTEGER;
    result JSONB;
BEGIN
    -- Lấy thông tin
    SELECT * INTO flow_record FROM interview_flow_tracking WHERE application_id = application_id_param;
    SELECT * INTO app_record FROM applications WHERE id = application_id_param;
    SELECT * INTO candidate_record FROM candidates WHERE id = app_record.candidate_id;
    
    IF flow_record IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Interview flow not found');
    END IF;
    
    next_round := flow_record.current_round + 1;
    
    -- Kiểm tra có thể advance không
    IF next_round > 3 THEN
        RETURN jsonb_build_object('success', false, 'message', 'Already at final round');
    END IF;
    
    -- Lấy interviewer cho round tiếp theo
    SELECT * INTO next_interviewer 
    FROM get_interviewer_for_department_round(app_record.department, next_round);
    
    -- Update flow record
    IF next_round = 2 THEN
        UPDATE interview_flow_tracking 
        SET 
            current_round = 2,
            round1_status = 'PASSED',
            round1_completed_date = NOW(),
            round1_notes = current_round_notes,
            round2_interviewer = COALESCE(next_interviewer.interviewer_name, 'Technical Team'),
            round2_status = 'SCHEDULED',
            updated_at = NOW()
        WHERE application_id = application_id_param;
        
    ELSIF next_round = 3 THEN
        UPDATE interview_flow_tracking 
        SET 
            current_round = 3,
            round2_status = 'PASSED', 
            round2_completed_date = NOW(),
            round2_notes = current_round_notes,
            round3_interviewer = COALESCE(next_interviewer.interviewer_name, 'Management Team'),
            round3_status = 'SCHEDULED',
            updated_at = NOW()
        WHERE application_id = application_id_param;
    END IF;
    
    -- Update candidate metadata
    UPDATE candidates 
    SET 
        interview_flow_metadata = jsonb_set(
            interview_flow_metadata,
            '{current_round}',
            to_jsonb(next_round)
        ),
        interview_flow_metadata = jsonb_set(
            interview_flow_metadata,
            '{current_interviewer}',
            to_jsonb(COALESCE(next_interviewer.interviewer_name, 'Team Lead'))
        ),
        interview_flow_metadata = jsonb_set(
            interview_flow_metadata,
            '{last_advanced_at}',
            to_jsonb(NOW()::TEXT)
        ),
        updated_at = NOW()
    WHERE id = app_record.candidate_id;
    
    -- Update application để trigger email (GIỮ NGUYÊN status = INTERVIEW)
    UPDATE applications 
    SET 
        interviewer = COALESCE(next_interviewer.interviewer_name, 'Team Lead'),
        email_sent = false, -- Reset để trigger email mới
        auto_processed = false,
        last_action_date = NOW()
    WHERE id = application_id_param;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Advanced to round ' || next_round,
        'current_round', next_round,
        'next_interviewer', COALESCE(next_interviewer.interviewer_name, 'Team Lead')
    );
END;
$$ LANGUAGE plpgsql;

-- 7. Function lấy template code dựa trên round (tận dụng template hiện tại)
CREATE OR REPLACE FUNCTION get_interview_template_code_enhanced(application_id_param UUID)
RETURNS VARCHAR AS $$
DECLARE
    app_record RECORD;
    candidate_record RECORD;
    current_round INTEGER;
BEGIN
    -- Lấy thông tin
    SELECT * INTO app_record FROM applications WHERE id = application_id_param;
    SELECT * INTO candidate_record FROM candidates WHERE id = app_record.candidate_id;
    
    -- Nếu không phải INTERVIEW, dùng logic cũ
    IF app_record.status != 'INTERVIEW' THEN
        RETURN CASE 
            WHEN app_record.status = 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
            WHEN app_record.status = 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
            ELSE 'TEMPLATE_INTERVIEW_INVITATION'
        END;
    END IF;
    
    -- Lấy round hiện tại từ metadata
    current_round := COALESCE((candidate_record.interview_flow_metadata->>'current_round')::INTEGER, 1);
    
    -- Trả về template code dựa trên round (TẬN DỤNG template INTERVIEW hiện tại)
    RETURN CASE 
        WHEN current_round = 1 THEN 'TEMPLATE_INTERVIEW_INVITATION' -- Tận dụng template hiện tại
        WHEN current_round = 2 THEN 'TEMPLATE_INTERVIEW_ROUND_2'     -- Template mới cho round 2
        WHEN current_round = 3 THEN 'TEMPLATE_INTERVIEW_ROUND_3'     -- Template mới cho round 3
        ELSE 'TEMPLATE_INTERVIEW_INVITATION' -- Fallback
    END;
END;
$$ LANGUAGE plpgsql;

-- 8. View tổng hợp cho màn hình flow
CREATE OR REPLACE VIEW interview_flow_summary AS
SELECT 
    a.id as application_id,
    a.status as application_status,
    a.position,
    a.department,
    
    c.id as candidate_id,
    c.full_name as candidate_name,
    c.email as candidate_email,
    c.interview_flow_metadata,
    
    ift.current_round,
    ift.total_rounds,
    ift.flow_status,
    
    -- Round 1
    ift.round1_interviewer,
    ift.round1_status,
    ift.round1_scheduled_date,
    ift.round1_completed_date,
    
    -- Round 2
    ift.round2_interviewer,
    ift.round2_status,
    ift.round2_scheduled_date,
    ift.round2_completed_date,
    
    -- Round 3
    ift.round3_interviewer,
    ift.round3_status,
    ift.round3_scheduled_date,
    ift.round3_completed_date,
    
    -- Current round info
    CASE 
        WHEN ift.current_round = 1 THEN ift.round1_interviewer
        WHEN ift.current_round = 2 THEN ift.round2_interviewer
        WHEN ift.current_round = 3 THEN ift.round3_interviewer
    END as current_interviewer,
    
    CASE 
        WHEN ift.current_round = 1 THEN ift.round1_status
        WHEN ift.current_round = 2 THEN ift.round2_status
        WHEN ift.current_round = 3 THEN ift.round3_status
    END as current_round_status,
    
    -- Progress
    (
        CASE WHEN ift.round1_status = 'PASSED' THEN 1 ELSE 0 END +
        CASE WHEN ift.round2_status = 'PASSED' THEN 1 ELSE 0 END +
        CASE WHEN ift.round3_status = 'PASSED' THEN 1 ELSE 0 END
    ) as rounds_passed,
    
    ift.created_at as flow_created_at,
    ift.updated_at as flow_updated_at

FROM applications a
LEFT JOIN candidates c ON a.candidate_id = c.id
LEFT JOIN interview_flow_tracking ift ON a.id = ift.application_id
WHERE a.status = 'INTERVIEW' -- Chỉ show candidates đang trong flow interview
ORDER BY ift.updated_at DESC;

-- 9. Insert sample data cho department interviewers
INSERT INTO department_interviewers (department, round_number, interviewer_name, interviewer_title, interviewer_email) VALUES 
-- IT Department
('IT', 1, 'Nguyễn Văn An', 'HR Manager', 'hr@company.com'),
('IT', 2, 'Trần Minh Tuấn', 'Technical Lead', 'tech.lead@company.com'),
('IT', 3, 'Lê Thị Hoa', 'IT Director', 'it.director@company.com'),

-- Sales Department  
('Sales', 1, 'Phạm Thị Lan', 'HR Manager', 'hr@company.com'),
('Sales', 2, 'Võ Minh Khôi', 'Sales Manager', 'sales.manager@company.com'),
('Sales', 3, 'Đặng Quốc Bình', 'Sales Director', 'sales.director@company.com'),

-- Marketing Department
('Marketing', 1, 'Nguyễn Thị Mai', 'HR Manager', 'hr@company.com'),
('Marketing', 2, 'Hoàng Văn Đức', 'Marketing Manager', 'marketing.manager@company.com'),
('Marketing', 3, 'Trần Thị Nga', 'Marketing Director', 'marketing.director@company.com'),

-- Finance Department
('Finance', 1, 'Lê Văn Nam', 'HR Manager', 'hr@company.com'),
('Finance', 2, 'Phan Thị Linh', 'Finance Manager', 'finance.manager@company.com'),
('Finance', 3, 'Ngô Minh Tâm', 'Finance Director', 'finance.director@company.com')

ON CONFLICT (department, round_number) WHERE is_active = true DO UPDATE SET
    interviewer_name = EXCLUDED.interviewer_name,
    interviewer_title = EXCLUDED.interviewer_title,
    interviewer_email = EXCLUDED.interviewer_email,
    updated_at = NOW();

-- 10. Tạo email templates - TẬN DỤNG template INTERVIEW hiện tại cho round 1
INSERT INTO email_templates (template_code, template_name, subject_template, body_template, is_active, variables) VALUES 

-- Round 2: Template mới (khác người phỏng vấn)
('TEMPLATE_INTERVIEW_ROUND_2', 'Thư mời phỏng vấn vòng 2 - Chuyên môn', 
'🎉 Chúc mừng! Mời phỏng vấn vòng 2 - {{position}} - {{candidateTitle}} {{candidateName}}',
'Kính chào {{candidateTitle}} {{candidateName}},

🎉 Chúc mừng! {{candidateTitle}} đã vượt qua vòng phỏng vấn đầu tiên một cách xuất sắc.

Chúng tôi rất vui mừng được mời {{candidateTitle}} tham gia vòng phỏng vấn thứ 2 - Đánh giá chuyên môn:

📅 THÔNG TIN PHỎNG VẤN VÒNG 2:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}} - {{interviewerTitle}}
• Thời lượng: Khoảng 90 phút

🎯 NỘI DUNG VÒNG 2:
• Đánh giá kỹ năng chuyên môn
• Thảo luận về kinh nghiệm dự án
• Bài test thực hành (nếu có)
• Trao đổi về kỹ năng kỹ thuật

📋 CHUẨN BỊ:
• Xem lại portfolio/dự án đã thực hiện
• Mang theo laptop cá nhân (nếu cần)
• Chuẩn bị câu hỏi về công việc/team

Chúc {{candidateTitle}} chuẩn bị tốt và thành công!

Trân trọng,
{{contactPerson}}
{{companyName}}
📧 {{companyEmail}} | ☎️ {{contactPhone}}', true,
'{"candidateName": "Tên ứng viên", "candidateTitle": "Anh/Chị", "position": "Vị trí", "interviewDate": "Ngày PV", "interviewTime": "Giờ PV", "interviewLocation": "Địa điểm", "interviewer": "Người PV", "interviewerTitle": "Chức danh PV", "contactPerson": "Người liên hệ", "companyName": "Tên công ty", "companyEmail": "Email", "contactPhone": "SĐT"}'),

-- Round 3: Template mới (người phỏng vấn cấp cao)
('TEMPLATE_INTERVIEW_ROUND_3', 'Thư mời phỏng vấn vòng cuối với Ban Giám đốc', 
'🌟 Xuất sắc! Mời phỏng vấn vòng cuối - {{position}} - {{candidateTitle}} {{candidateName}}',
'Kính chào {{candidateTitle}} {{candidateName}},

🌟 Xuất sắc! {{candidateTitle}} đã vượt qua 2 vòng phỏng vấn một cách ấn tượng.

Đây là lời mời tham gia vòng phỏng vấn cuối cùng với Ban Lãnh đạo:

📅 THÔNG TIN PHỎNG VẤN VÒNG CUỐI:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}} - {{interviewerTitle}}
• Thời lượng: 45-60 phút

🎯 NỘI DUNG VÒNG CUỐI:
• Trao đổi về tầm nhìn và mục tiêu nghề nghiệp
• Thảo luận văn hóa công ty và giá trị cốt lõi
• Thương lượng điều kiện làm việc
• Giải đáp các thắc mắc về công việc

💼 LƯU Ý QUAN TRỌNG:
• Đây là vòng phỏng vấn cuối cùng
• Kết quả sẽ có trong 2-3 ngày làm việc
• Mang theo bản gốc các giấy tờ cần thiết

Chúng tôi rất mong được chào đón {{candidateTitle}} vào đội ngũ {{companyName}}!

Chúc {{candidateTitle}} thành công!

Trân trọng,
{{contactPerson}}
{{companyName}}
📧 {{companyEmail}} | ☎️ {{contactPhone}}', true,
'{"candidateName": "Tên ứng viên", "candidateTitle": "Anh/Chị", "position": "Vị trí", "interviewDate": "Ngày PV", "interviewTime": "Giờ PV", "interviewLocation": "Địa điểm", "interviewer": "Người PV", "interviewerTitle": "Chức danh PV", "contactPerson": "Người liên hệ", "companyName": "Tên công ty", "companyEmail": "Email", "contactPhone": "SĐT"}')

ON CONFLICT (template_code) DO UPDATE SET
    template_name = EXCLUDED.template_name,
    subject_template = EXCLUDED.subject_template,
    body_template = EXCLUDED.body_template,
    variables = EXCLUDED.variables,
    updated_at = NOW();

-- 11. Comments
COMMENT ON TABLE department_interviewers IS 'Cấu hình người phỏng vấn theo department và round';
COMMENT ON TABLE interview_flow_tracking IS 'Theo dõi flow phỏng vấn nhiều vòng - không ảnh hưởng luồng chính';
COMMENT ON COLUMN candidates.interview_flow_metadata IS 'Metadata JSONB cho flow phỏng vấn';
COMMENT ON VIEW interview_flow_summary IS 'View tổng hợp cho màn hình quản lý flow phỏng vấn';
COMMENT ON FUNCTION get_interview_template_code_enhanced IS 'Lấy template code - tận dụng template hiện tại cho round 1';

-- 12. Sample usage queries (có thể xóa sau khi test)
/*
-- Xem flow của candidate
SELECT * FROM interview_flow_summary WHERE candidate_name LIKE '%Nguyễn%';

-- Advance candidate to next round
SELECT advance_interview_to_next_round('application-uuid', 'Candidate performed well in round 1');

-- Lấy template code cho application
SELECT get_interview_template_code_enhanced('application-uuid');

-- Xem interviewers của department IT
SELECT * FROM department_interviewers WHERE department = 'IT' ORDER BY round_number;
*/
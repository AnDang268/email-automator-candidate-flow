-- =============================================================================
-- ENHANCED DEPARTMENT-BASED INTERVIEW SCHEMA - MULTI-ROUND TEMPLATE SYSTEM
-- =============================================================================
-- Features:
-- ✅ Reuse existing INTERVIEW template for Round 1
-- ✅ Support for Round 2, 3 with department-specific interviewers
-- ✅ Backward compatible with current status flow 
-- ✅ Enhanced flow management screen
-- ✅ Smart template selection based on round and status
-- ✅ Auto-progression when "PASSED" status is set

-- 1. Enhanced department_interviewers table
CREATE TABLE IF NOT EXISTS department_interviewers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    department VARCHAR(100) NOT NULL,
    round_number INTEGER NOT NULL CHECK (round_number >= 1 AND round_number <= 3),
    interviewer_name VARCHAR(255) NOT NULL,
    interviewer_title VARCHAR(100), 
    interviewer_email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_dept_interviewers_dept ON department_interviewers(department);
CREATE INDEX IF NOT EXISTS idx_dept_interviewers_round ON department_interviewers(round_number);
CREATE INDEX IF NOT EXISTS idx_dept_interviewers_active ON department_interviewers(is_active);
CREATE UNIQUE INDEX IF NOT EXISTS idx_dept_interviewers_unique ON department_interviewers(department, round_number) WHERE is_active = true;

-- 2. Enhanced interview_flow_tracking table
CREATE TABLE IF NOT EXISTS interview_flow_tracking (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    current_round INTEGER DEFAULT 1 CHECK (current_round >= 1 AND current_round <= 3),
    total_rounds INTEGER DEFAULT 3 CHECK (total_rounds >= 1 AND total_rounds <= 3),
    
    -- Round 1 details
    round1_interviewer VARCHAR(255),
    round1_status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, SCHEDULED, COMPLETED, PASSED, FAILED
    round1_scheduled_date TIMESTAMPTZ,
    round1_completed_date TIMESTAMPTZ,
    round1_notes TEXT,
    round1_email_sent BOOLEAN DEFAULT false,
    
    -- Round 2 details  
    round2_interviewer VARCHAR(255),
    round2_status VARCHAR(20) DEFAULT 'PENDING',
    round2_scheduled_date TIMESTAMPTZ,
    round2_completed_date TIMESTAMPTZ,
    round2_notes TEXT,
    round2_email_sent BOOLEAN DEFAULT false,
    
    -- Round 3 details
    round3_interviewer VARCHAR(255), 
    round3_status VARCHAR(20) DEFAULT 'PENDING',
    round3_scheduled_date TIMESTAMPTZ,
    round3_completed_date TIMESTAMPTZ,
    round3_notes TEXT,
    round3_email_sent BOOLEAN DEFAULT false,
    
    -- Flow metadata
    flow_status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, COMPLETED, CANCELLED
    rounds_passed INTEGER DEFAULT 0,
    department VARCHAR(100),
    position VARCHAR(255),
    candidate_name VARCHAR(255),
    candidate_email VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enhanced indexes
CREATE INDEX IF NOT EXISTS idx_interview_flow_app_id ON interview_flow_tracking(application_id);
CREATE INDEX IF NOT EXISTS idx_interview_flow_current_round ON interview_flow_tracking(current_round);
CREATE INDEX IF NOT EXISTS idx_interview_flow_status ON interview_flow_tracking(flow_status);
CREATE INDEX IF NOT EXISTS idx_interview_flow_dept ON interview_flow_tracking(department);
CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_flow_app_unique ON interview_flow_tracking(application_id);

-- 3. Add interview_flow_metadata to candidates table
ALTER TABLE candidates 
ADD COLUMN IF NOT EXISTS interview_flow_metadata JSONB DEFAULT '{}';

-- JSONB index
CREATE INDEX IF NOT EXISTS idx_candidates_interview_flow_metadata ON candidates USING gin(interview_flow_metadata);

-- 4. Enhanced function to get interviewer for department and round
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
    ORDER BY di.sort_order ASC
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- 5. Function to auto-create interview flow when status = INTERVIEW
CREATE OR REPLACE FUNCTION auto_create_interview_flow()
RETURNS TRIGGER AS $$
DECLARE
    candidate_info RECORD;
    interviewer_info RECORD;
BEGIN
    -- Only trigger when status changes to INTERVIEW
    IF NEW.status = 'INTERVIEW' AND (OLD.status IS NULL OR OLD.status != 'INTERVIEW') THEN
        
        -- Get candidate information
        SELECT c.full_name, c.email, c.department 
        INTO candidate_info
        FROM candidates c 
        WHERE c.id = NEW.candidate_id;
        
        -- Check if flow already exists
        IF NOT EXISTS (SELECT 1 FROM interview_flow_tracking WHERE application_id = NEW.id) THEN
            
            -- Get Round 1 interviewer for department
            SELECT interviewer_name, interviewer_title, interviewer_email
            INTO interviewer_info
            FROM get_interviewer_for_department_round(
                COALESCE(NEW.department, candidate_info.department, 'General'), 
                1
            );
            
            -- Create flow tracking record
            INSERT INTO interview_flow_tracking (
                application_id,
                current_round,
                total_rounds,
                round1_interviewer,
                round1_status,
                round1_scheduled_date,
                flow_status,
                department,
                position,
                candidate_name,
                candidate_email
            ) VALUES (
                NEW.id,
                1,
                3,
                COALESCE(NEW.interviewer, interviewer_info.interviewer_name),
                'SCHEDULED',
                NEW.interview_date,
                'ACTIVE',
                COALESCE(NEW.department, candidate_info.department, 'General'),
                NEW.position,
                candidate_info.full_name,
                candidate_info.email
            );
            
            -- Update candidate metadata
            UPDATE candidates 
            SET interview_flow_metadata = jsonb_set(
                COALESCE(interview_flow_metadata, '{}'),
                '{current_round}',
                '1'
            )
            WHERE id = NEW.candidate_id;
            
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. Function to advance to next interview round
CREATE OR REPLACE FUNCTION advance_interview_to_next_round(
    p_application_id UUID,
    p_round_notes TEXT DEFAULT NULL
)
RETURNS TABLE(
    success BOOLEAN,
    message TEXT,
    current_round INTEGER,
    next_interviewer VARCHAR(255)
) AS $$
DECLARE
    flow_record interview_flow_tracking%ROWTYPE;
    next_round INTEGER;
    interviewer_info RECORD;
    application_info RECORD;
BEGIN
    -- Get flow record
    SELECT * INTO flow_record 
    FROM interview_flow_tracking 
    WHERE application_id = p_application_id;
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Interview flow not found', 0, NULL::VARCHAR(255);
        RETURN;
    END IF;
    
    -- Check if can advance
    IF flow_record.current_round >= 3 THEN
        RETURN QUERY SELECT false, 'Already at final round', flow_record.current_round, NULL::VARCHAR(255);
        RETURN;
    END IF;
    
    -- Calculate next round
    next_round := flow_record.current_round + 1;
    
    -- Get next interviewer
    SELECT interviewer_name, interviewer_title, interviewer_email
    INTO interviewer_info
    FROM get_interviewer_for_department_round(flow_record.department, next_round);
    
    -- Update current round status to PASSED and add notes
    IF flow_record.current_round = 1 THEN
        UPDATE interview_flow_tracking 
        SET round1_status = 'PASSED',
            round1_completed_date = NOW(),
            round1_notes = p_round_notes,
            round2_interviewer = interviewer_info.interviewer_name,
            round2_status = 'SCHEDULED',
            current_round = next_round,
            rounds_passed = 1,
            updated_at = NOW()
        WHERE application_id = p_application_id;
    ELSIF flow_record.current_round = 2 THEN
        UPDATE interview_flow_tracking 
        SET round2_status = 'PASSED',
            round2_completed_date = NOW(),
            round2_notes = p_round_notes,
            round3_interviewer = interviewer_info.interviewer_name,
            round3_status = 'SCHEDULED',
            current_round = next_round,
            rounds_passed = 2,
            updated_at = NOW()
        WHERE application_id = p_application_id;
    END IF;
    
    -- Update candidate metadata
    UPDATE candidates 
    SET interview_flow_metadata = jsonb_set(
        COALESCE(interview_flow_metadata, '{}'),
        '{current_round}',
        next_round::text::jsonb
    )
    WHERE id = (SELECT candidate_id FROM applications WHERE id = p_application_id);
    
    -- Reset application email flags to trigger new email
    UPDATE applications 
    SET email_sent = false,
        auto_processed = false,
        interviewer = interviewer_info.interviewer_name,
        updated_at = NOW()
    WHERE id = p_application_id;
    
    RETURN QUERY SELECT true, 
                        'Advanced to round ' || next_round, 
                        next_round, 
                        interviewer_info.interviewer_name;
END;
$$ LANGUAGE plpgsql;

-- 7. Enhanced function to get template code based on round
CREATE OR REPLACE FUNCTION get_interview_template_code_enhanced(p_application_id UUID)
RETURNS VARCHAR(100) AS $$
DECLARE
    flow_record interview_flow_tracking%ROWTYPE;
    app_status VARCHAR(20);
BEGIN
    -- Get application status
    SELECT status INTO app_status FROM applications WHERE id = p_application_id;
    
    -- If not INTERVIEW status, use original logic
    IF app_status != 'INTERVIEW' THEN
        RETURN CASE 
            WHEN app_status = 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
            WHEN app_status = 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
            ELSE 'TEMPLATE_INTERVIEW_INVITATION'
        END;
    END IF;
    
    -- Get flow record for INTERVIEW status
    SELECT * INTO flow_record FROM interview_flow_tracking WHERE application_id = p_application_id;
    
    IF NOT FOUND THEN
        -- Fallback to original template for round 1
        RETURN 'TEMPLATE_INTERVIEW_INVITATION';
    END IF;
    
    -- Return template based on current round
    RETURN CASE flow_record.current_round
        WHEN 1 THEN 'TEMPLATE_INTERVIEW_INVITATION'  -- Reuse existing template
        WHEN 2 THEN 'TEMPLATE_INTERVIEW_ROUND_2'
        WHEN 3 THEN 'TEMPLATE_INTERVIEW_ROUND_3'
        ELSE 'TEMPLATE_INTERVIEW_INVITATION'
    END;
END;
$$ LANGUAGE plpgsql;

-- 8. Enhanced interview flow summary view
CREATE OR REPLACE VIEW interview_flow_summary AS
SELECT 
    ift.id as flow_id,
    ift.application_id,
    ift.current_round,
    ift.total_rounds,
    ift.flow_status,
    ift.rounds_passed,
    ift.department,
    ift.position,
    ift.candidate_name,
    ift.candidate_email,
    c.id as candidate_id,
    
    -- Round 1 details
    ift.round1_interviewer,
    ift.round1_status,
    ift.round1_scheduled_date,
    ift.round1_completed_date,
    ift.round1_email_sent,
    
    -- Round 2 details
    ift.round2_interviewer,
    ift.round2_status,
    ift.round2_scheduled_date,
    ift.round2_completed_date,
    ift.round2_email_sent,
    
    -- Round 3 details
    ift.round3_interviewer,
    ift.round3_status,
    ift.round3_scheduled_date,
    ift.round3_completed_date,
    ift.round3_email_sent,
    
    -- Current round info
    CASE ift.current_round
        WHEN 1 THEN ift.round1_interviewer
        WHEN 2 THEN ift.round2_interviewer
        WHEN 3 THEN ift.round3_interviewer
    END as current_interviewer,
    
    CASE ift.current_round
        WHEN 1 THEN ift.round1_status
        WHEN 2 THEN ift.round2_status
        WHEN 3 THEN ift.round3_status
    END as current_round_status,
    
    -- Meta
    a.status as application_status,
    ift.created_at as flow_created_at,
    ift.updated_at as flow_updated_at
    
FROM interview_flow_tracking ift
JOIN applications a ON a.id = ift.application_id
JOIN candidates c ON c.id = a.candidate_id
ORDER BY ift.updated_at DESC;

-- 9. Trigger for auto-creating interview flow
DROP TRIGGER IF EXISTS trigger_auto_create_interview_flow ON applications;
CREATE TRIGGER trigger_auto_create_interview_flow
    AFTER UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION auto_create_interview_flow();

-- 10. Function to handle round completion automatically
CREATE OR REPLACE FUNCTION handle_round_completion()
RETURNS TRIGGER AS $$
DECLARE
    round_column TEXT;
    status_value TEXT;
BEGIN
    -- Determine which round status was updated
    IF NEW.round1_status != OLD.round1_status AND NEW.round1_status = 'PASSED' THEN
        round_column := 'round1';
        status_value := NEW.round1_status;
    ELSIF NEW.round2_status != OLD.round2_status AND NEW.round2_status = 'PASSED' THEN
        round_column := 'round2';
        status_value := NEW.round2_status;
    ELSIF NEW.round3_status != OLD.round3_status AND NEW.round3_status = 'PASSED' THEN
        round_column := 'round3';
        status_value := NEW.round3_status;
    ELSE
        RETURN NEW;
    END IF;
    
    -- If status changed to PASSED, auto-advance to next round
    IF status_value = 'PASSED' AND round_column IN ('round1', 'round2') THEN
        PERFORM advance_interview_to_next_round(
            NEW.application_id, 
            'Auto-advanced after ' || round_column || ' completion'
        );
    ELSIF status_value = 'PASSED' AND round_column = 'round3' THEN
        -- Final round passed - update application to ACCEPT
        UPDATE applications 
        SET status = 'ACCEPT', 
            email_sent = false, 
            auto_processed = false 
        WHERE id = NEW.application_id;
        
        UPDATE interview_flow_tracking 
        SET flow_status = 'COMPLETED' 
        WHERE application_id = NEW.application_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto round completion
DROP TRIGGER IF EXISTS trigger_handle_round_completion ON interview_flow_tracking;
CREATE TRIGGER trigger_handle_round_completion
    AFTER UPDATE ON interview_flow_tracking
    FOR EACH ROW
    EXECUTE FUNCTION handle_round_completion();

-- 11. Insert sample department interviewers
INSERT INTO department_interviewers (department, round_number, interviewer_name, interviewer_title, interviewer_email, sort_order) VALUES 
-- IT Department
('IT', 1, 'Nguyễn Thị Lan', 'HR Manager', 'hr@company.com', 1),
('IT', 2, 'Trần Văn Hùng', 'Technical Lead', 'tech.lead@company.com', 1),
('IT', 3, 'Lê Minh Quang', 'IT Director', 'it.director@company.com', 1),

-- Sales Department
('Sales', 1, 'Nguyễn Thị Lan', 'HR Manager', 'hr@company.com', 1),
('Sales', 2, 'Phạm Thị Mai', 'Sales Manager', 'sales.manager@company.com', 1),
('Sales', 3, 'Hoàng Văn Long', 'Sales Director', 'sales.director@company.com', 1),

-- Marketing Department
('Marketing', 1, 'Nguyễn Thị Lan', 'HR Manager', 'hr@company.com', 1),
('Marketing', 2, 'Hoàng Văn Đức', 'Marketing Manager', 'marketing.manager@company.com', 1),
('Marketing', 3, 'Trần Thị Nga', 'Marketing Director', 'marketing.director@company.com', 1),

-- Finance Department
('Finance', 1, 'Nguyễn Thị Lan', 'HR Manager', 'hr@company.com', 1),
('Finance', 2, 'Phan Thị Linh', 'Finance Manager', 'finance.manager@company.com', 1),
('Finance', 3, 'Ngô Minh Tâm', 'Finance Director', 'finance.director@company.com', 1)

ON CONFLICT (department, round_number) WHERE is_active = true DO UPDATE SET
    interviewer_name = EXCLUDED.interviewer_name,
    interviewer_title = EXCLUDED.interviewer_title,
    interviewer_email = EXCLUDED.interviewer_email,
    sort_order = EXCLUDED.sort_order,
    updated_at = NOW();

-- 12. Enhanced email templates for rounds 2 and 3
INSERT INTO email_templates (template_code, template_name, subject_template, body_template, is_active, variables) VALUES 

-- Round 2: Enhanced template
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

-- Round 3: Enhanced template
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

-- 13. Comments for documentation
COMMENT ON TABLE department_interviewers IS 'Cấu hình người phỏng vấn theo department và round - Enhanced version';
COMMENT ON TABLE interview_flow_tracking IS 'Theo dõi flow phỏng vấn nhiều vòng với auto-progression';
COMMENT ON COLUMN candidates.interview_flow_metadata IS 'Metadata JSONB cho flow phỏng vấn - Enhanced với round tracking';
COMMENT ON VIEW interview_flow_summary IS 'View tổng hợp enhanced cho màn hình quản lý flow phỏng vấn';
COMMENT ON FUNCTION get_interview_template_code_enhanced(UUID) IS 'Lấy template code enhanced - tận dụng template hiện tại cho round 1';
COMMENT ON FUNCTION advance_interview_to_next_round(UUID, TEXT) IS 'Function advance round với auto email trigger';

-- 14. Sample usage queries for testing
/*
-- Xem flow summary
SELECT * FROM interview_flow_summary WHERE candidate_name LIKE '%Nguyễn%';

-- Advance to next round
SELECT advance_interview_to_next_round('application-uuid', 'Excellent performance in round 1');

-- Get template code for application
SELECT get_interview_template_code_enhanced('application-uuid');

-- Check department interviewers
SELECT * FROM department_interviewers WHERE department = 'IT' ORDER BY round_number;

-- Manual flow creation for existing INTERVIEW applications
INSERT INTO interview_flow_tracking (application_id, department, position, candidate_name, candidate_email, round1_interviewer)
SELECT a.id, a.department, a.position, c.full_name, c.email, a.interviewer
FROM applications a
JOIN candidates c ON c.id = a.candidate_id  
WHERE a.status = 'INTERVIEW' 
AND NOT EXISTS (SELECT 1 FROM interview_flow_tracking WHERE application_id = a.id);
*/
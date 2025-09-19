-- ==========================================================================
-- INSERT POSITIONS AND COMPANY CONTACTS DATA
-- ==========================================================================

-- Insert company contacts
INSERT INTO public.company_contacts (
    employee_code, full_name, position_title, email, phone,
    department_id, can_be_hr_contact, can_be_interviewer, can_send_emails, is_active, sort_order
) VALUES
    (
        'HR001',
        'Trần Thúy Ngọc',
        'Trưởng bộ phận Hành chính – Nhân sự',
        'nhansu@kienthanhtin.com',
        '0919 534 349',
        2, -- HR Department
        true,
        true,
        true,
        true,
        1
    ),
    (
        'IT001',
        'Phạm Văn An',
        'IT Manager',
        'it@kienthanhtin.com',
        '(028) 3751 9135',
        1, -- IT Department
        false,
        true,
        true,
        true,
        2
    ),
    (
        'MKT001',
        'Nguyễn Thị Mai',
        'Trưởng phòng Marketing',
        'marketing@kienthanhtin.com',
        '(028) 3xxx-2001',
        4, -- Marketing Department
        false,
        true,
        true,
        true,
        3
    ),
    (
        'SAL001',
        'Trần Minh Tuấn',
        'Sales Manager',
        'sales@kienthanhtin.com',
        '(028) 3xxx-3001',
        3, -- Sales Department
        false,
        true,
        true,
        true,
        4
    ),
    (
        'FIN001',
        'Đỗ Thị Lan',
        'Finance Manager',
        'finance@kienthanhtin.com',
        '(028) 3xxx-5001',
        5, -- Finance Department
        false,
        true,
        true,
        true,
        5
    )
ON CONFLICT (employee_code) DO NOTHING;

-- Insert positions
INSERT INTO public.positions (
    position_code, position_name, description, requirements, benefits,
    department_id, hr_contact_id, interviewer_id,
    salary_range_min, salary_range_max, salary_currency,
    job_type, employment_type, experience_required, urgent_level, status, priority
)
SELECT
    'DEV001',
    'Lập trình viên Frontend React',
    'Phát triển giao diện người dùng sử dụng React, TypeScript và các công nghệ frontend hiện đại',
    'Kinh nghiệm 2+ năm với React, TypeScript, HTML/CSS',
    'Lương cạnh tranh, bảo hiểm đầy đủ, môi trường làm việc năng động',
    1, -- IT Department
    hr.id,
    it.id,
    15000000,
    25000000,
    'VND',
    'full_time',
    'permanent',
    '2+ years',
    'normal',
    'active',
    4
FROM
    (SELECT id FROM public.company_contacts WHERE employee_code = 'HR001') hr,
    (SELECT id FROM public.company_contacts WHERE employee_code = 'IT001') it

UNION ALL

SELECT
    'MKT001',
    'Content Marketing',
    'Phát triển và thực hiện chiến lược content marketing để tăng nhận diện thương hiệu',
    'Kinh nghiệm marketing, kỹ năng viết tốt, hiểu biết về SEO',
    'Lương thỏa thuận, thưởng hiệu suất, cơ hội phát triển nghề nghiệp',
    4, -- Marketing Department
    hr.id,
    mkt.id,
    12000000,
    18000000,
    'VND',
    'full_time',
    'permanent',
    '1+ years',
    'high',
    'active',
    3
FROM
    (SELECT id FROM public.company_contacts WHERE employee_code = 'HR001') hr,
    (SELECT id FROM public.company_contacts WHERE employee_code = 'MKT001') mkt

UNION ALL

SELECT
    'HR001',
    'Nhân viên Nhân sự',
    'Hỗ trợ các hoạt động tuyển dụng, quản lý hồ sơ nhân viên và hành chính nhân sự',
    'Tốt nghiệp đại học, kỹ năng giao tiếp tốt, sử dụng thành thạo máy tính',
    'Lương cơ bản + thưởng, đào tạo nghiệp vụ, môi trường thân thiện',
    2, -- HR Department
    hr.id,
    hr.id,
    8000000,
    12000000,
    'VND',
    'full_time',
    'permanent',
    'Fresher',
    'normal',
    'active',
    2
FROM
    (SELECT id FROM public.company_contacts WHERE employee_code = 'HR001') hr

UNION ALL

SELECT
    'SAL001',
    'Nhân viên Kinh doanh',
    'Tìm kiếm khách hàng mới, chăm sóc khách hàng hiện tại và đạt chỉ tiêu doanh số',
    'Kinh nghiệm bán hàng, kỹ năng giao tiếp tốt, có xe máy',
    'Lương cơ bản + hoa hồng hấp dẫn, thưởng đạt target',
    3, -- Sales Department
    hr.id,
    sal.id,
    10000000,
    20000000,
    'VND',
    'full_time',
    'permanent',
    '1+ years',
    'high',
    'active',
    4
FROM
    (SELECT id FROM public.company_contacts WHERE employee_code = 'HR001') hr,
    (SELECT id FROM public.company_contacts WHERE employee_code = 'SAL001') sal

UNION ALL

SELECT
    'FIN001',
    'Kế toán',
    'Thực hiện các công việc kế toán, lập báo cáo tài chính và hỗ trợ kiểm toán',
    'Tốt nghiệp chuyên ngành Kế toán, có chứng chỉ kế toán trưởng là lợi thế',
    'Lương ổn định, môi trường làm việc chuyên nghiệp, cơ hội thăng tiến',
    5, -- Finance Department
    hr.id,
    fin.id,
    9000000,
    15000000,
    'VND',
    'full_time',
    'permanent',
    '1+ years',
    'normal',
    'active',
    3
FROM
    (SELECT id FROM public.company_contacts WHERE employee_code = 'HR001') hr,
    (SELECT id FROM public.company_contacts WHERE employee_code = 'FIN001') fin

ON CONFLICT (position_code) DO NOTHING;

-- ==========================================================================
-- CREATE VIEWS AND FUNCTIONS
-- ==========================================================================

-- Create view for active positions
CREATE OR REPLACE VIEW public.v_positions_active AS
SELECT
    p.id,
    p.position_code,
    p.position_name,
    d.name as department_name,
    p.status,
    p.priority,
    p.urgent_level,
    p.salary_range_min,
    p.salary_range_max
FROM public.positions p
JOIN public.departments d ON p.department_id = d.id
WHERE p.status IN ('active', 'paused');

-- Create view for complete position info
CREATE OR REPLACE VIEW public.v_positions_complete AS
SELECT
    p.*,
    d.name as department_name,
    d.code as department_code,
    hr.full_name as hr_manager_name,
    hr.position_title as hr_manager_title,
    hr.email as hr_manager_email,
    hr.phone as hr_manager_phone,
    int.full_name as interviewer_name,
    int.position_title as interviewer_title,
    int.email as interviewer_email,
    int.phone as interviewer_phone,
    'CÔNG TY TNHH KIÊN THÀNH TÍN' as company_name,
    'nhansu@kienthanhtin.com' as company_email,
    '(028) 3751 9135' as company_phone
FROM public.positions p
JOIN public.departments d ON p.department_id = d.id
LEFT JOIN public.company_contacts hr ON p.hr_contact_id = hr.id
LEFT JOIN public.company_contacts int ON p.interviewer_id = int.id;

-- Create view for HR contacts
CREATE OR REPLACE VIEW public.v_hr_contacts AS
SELECT
    cc.*,
    d.name as department_name,
    d.code as department_code
FROM public.company_contacts cc
JOIN public.departments d ON cc.department_id = d.id
WHERE cc.can_be_hr_contact = true
  AND cc.is_active = true;

-- Create view for interviewers
CREATE OR REPLACE VIEW public.v_interviewers AS
SELECT
    cc.*,
    d.name as department_name,
    d.code as department_code
FROM public.company_contacts cc
JOIN public.departments d ON cc.department_id = d.id
WHERE cc.can_be_interviewer = true
  AND cc.is_active = true;

-- Create function to get active positions
CREATE OR REPLACE FUNCTION public.get_active_positions()
RETURNS TABLE (
    id uuid,
    position_code text,
    position_name text,
    department_name text,
    status text,
    priority integer
)
LANGUAGE sql
SECURITY DEFINER
AS $$
    SELECT
        p.id,
        p.position_code,
        p.position_name,
        d.name as department_name,
        p.status,
        p.priority
    FROM public.positions p
    JOIN public.departments d ON p.department_id = d.id
    WHERE p.status IN ('active', 'paused')
    ORDER BY p.priority DESC, p.position_name;
$$;

-- Grant permissions
GRANT SELECT ON public.v_positions_active TO authenticated;
GRANT SELECT ON public.v_positions_complete TO authenticated;
GRANT SELECT ON public.v_hr_contacts TO authenticated;
GRANT SELECT ON public.v_interviewers TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_positions() TO authenticated;
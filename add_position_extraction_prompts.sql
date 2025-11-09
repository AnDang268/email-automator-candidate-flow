-- Add AI extraction prompts for position fields
-- Purpose: Enable AI to extract position/job title information from CVs

INSERT INTO public.ai_extraction_prompts (
  field_name,
  prompt_template,
  example_input,
  example_output,
  validation_pattern,
  confidence_threshold,
  is_active,
  created_at,
  updated_at
) VALUES 
(
  'position',
  'Trích xuất vị trí công việc/chức danh mà ứng viên đang tìm kiếm hoặc ứng tuyển từ CV sau đây. Tìm trong các phần: mục tiêu nghề nghiệp, vị trí ứng tuyển, objective, career goal, desired position, job title. Trả về tên chức danh chính xác, không thêm thông tin phụ.

Quy tắc:
- Ưu tiên vị trí trong phần "Vị trí ứng tuyển" hoặc "Position Applied"
- Nếu không có, lấy từ "Mục tiêu nghề nghiệp" hoặc "Career Objective" 
- Nếu không có, lấy từ chức danh hiện tại hoặc gần nhất
- Chỉ trả về tên vị trí, không kèm mô tả
- Nếu có nhiều vị trí, chọn vị trí chính/ưu tiên nhất

Ví dụ đầu ra tốt: "Frontend Developer", "Marketing Manager", "Data Analyst"
Ví dụ đầu ra không tốt: "Tìm kiếm vị trí Frontend Developer", "Developer với kinh nghiệm 3 năm"',
  'CV của Nguyễn Văn A
  
Mục tiêu nghề nghiệp: Tìm kiếm vị trí Frontend Developer để phát triển kỹ năng React và TypeScript
  
Kinh nghiệm:
- Frontend Developer tại Công ty ABC (2021-2023)
- Junior Developer tại Công ty XYZ (2020-2021)',
  'Frontend Developer',
  '^[A-Za-z0-9\\s\\/\\-\\.\\(\\)]+$',
  0.6,
  true,
  now(),
  now()
),
(
  'desired_position', 
  'Trích xuất vị trí mong muốn/ứng tuyển từ CV. Tìm trong: vị trí ứng tuyển, desired position, target position, applying for. Chỉ trả về tên vị trí chính xác.',
  'CURRICULUM VITAE
  
Position Applied For: Senior Backend Developer
  
Personal Information:
Name: John Smith
Email: john@email.com',
  'Senior Backend Developer',
  '^[A-Za-z0-9\\s\\/\\-\\.\\(\\)]+$',
  0.7,
  true,
  now(),
  now()
),
(
  'job_title',
  'Trích xuất chức danh công việc hiện tại hoặc gần nhất của ứng viên từ phần kinh nghiệm làm việc. Chỉ lấy chức danh, không lấy tên công ty.',
  'Work Experience:
- Senior Software Engineer at Tech Company (2022-Present)
- Software Developer at StartupXYZ (2020-2022)
- Junior Developer at WebCorp (2019-2020)',
  'Senior Software Engineer',
  '^[A-Za-z0-9\\s\\/\\-\\.\\(\\)]+$',
  0.6,
  true,
  now(),
  now()
)
ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  example_input = EXCLUDED.example_input,
  example_output = EXCLUDED.example_output,
  validation_pattern = EXCLUDED.validation_pattern,
  confidence_threshold = EXCLUDED.confidence_threshold,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- Add comment
COMMENT ON TABLE public.ai_extraction_prompts IS 'Prompts for AI-based CV data extraction - enables position mapping functionality';
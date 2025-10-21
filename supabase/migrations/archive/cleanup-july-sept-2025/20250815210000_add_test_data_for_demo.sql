-- =============================================================================
-- ADD TEST DATA FOR DEMO
-- =============================================================================
-- This migration adds sample data to make the dashboard functional
-- =============================================================================

-- =============================================================================
-- Add test candidates data
-- =============================================================================
INSERT INTO public.candidates (id, full_name, email, phone, cv_url, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Nguyễn Văn An', 'nguyenvanan@example.com', '0901234567', 'https://example.com/cv1.pdf', NOW(), NOW()),
  (gen_random_uuid(), 'Trần Thị Bình', 'tranthibinh@example.com', '0902345678', 'https://example.com/cv2.pdf', NOW(), NOW()),
  (gen_random_uuid(), 'Lê Văn Cường', 'levancuong@example.com', '0903456789', 'https://example.com/cv3.pdf', NOW(), NOW()),
  (gen_random_uuid(), 'Phạm Thị Dung', 'phamthidung@example.com', '0904567890', 'https://example.com/cv4.pdf', NOW(), NOW()),
  (gen_random_uuid(), 'Hoàng Văn Em', 'hoangvanem@example.com', '0905678901', 'https://example.com/cv5.pdf', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- =============================================================================
-- Add test applications data
-- =============================================================================
INSERT INTO public.applications (id, candidate_id, status, position, department, hr_handler, interview_date, priority, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  c.id,
  (ARRAY['PENDING', 'INTERVIEW', 'ACCEPT', 'REJECT'])[floor(random() * 4 + 1)],
  (ARRAY['Software Engineer', 'Product Manager', 'UI/UX Designer', 'Data Analyst', 'HR Specialist'])[floor(random() * 5 + 1)],
  (ARRAY['IT', 'Product', 'Design', 'Analytics', 'HR'])[floor(random() * 5 + 1)],
  'HR Team',
  NOW() + (random() * 30 || ' days')::interval,
  (ARRAY['low', 'medium', 'high'])[floor(random() * 3 + 1)],
  NOW(),
  NOW()
FROM public.candidates c
ON CONFLICT DO NOTHING;

-- =============================================================================
-- Skip email templates for now due to structure differences
-- =============================================================================
-- Email templates will be added later with correct structure

-- =============================================================================
-- Add sample voting data if vote tables exist
-- =============================================================================
DO $$
BEGIN
  -- Add sample vote acts if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'vote_acts') THEN
    INSERT INTO public.vote_acts (id, title, description, performer, performance_order, is_active, created_at)
    VALUES 
      (gen_random_uuid(), 'Tiết mục ca hát solo', 'Trình diễn ca hát một mình với guitar', 'Nguyễn Văn A', 1, true, NOW()),
      (gen_random_uuid(), 'Tiết mục nhảy hiện đại', 'Vũ điệu hiện đại kết hợp với âm nhạc sôi động', 'Trần Thị B', 2, true, NOW()),
      (gen_random_uuid(), 'Tiết mục kịch ngắn', 'Kịch ngắn về cuộc sống sinh viên', 'Nhóm Kịch C', 3, true, NOW())
    ON CONFLICT DO NOTHING;
  END IF;
  
  -- Add sample vote judges if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'vote_judges') THEN
    INSERT INTO public.vote_judges (id, name, email, token, is_active, created_at)
    VALUES 
      (gen_random_uuid(), 'GS. Nguyễn Văn Giám khảo', 'giamkhao1@example.com', encode(gen_random_bytes(32), 'hex'), true, NOW()),
      (gen_random_uuid(), 'PGS. Trần Thị Chuyên gia', 'giamkhao2@example.com', encode(gen_random_bytes(32), 'hex'), true, NOW())
    ON CONFLICT (email) DO NOTHING;
  END IF;
END $$;

-- =============================================================================
-- Add email logs for demonstration
-- =============================================================================
INSERT INTO public.email_logs (id, application_id, template_code, recipient_email, subject, content, status, sent_at, created_at)
SELECT 
  gen_random_uuid(),
  a.id,
  'WELCOME_CANDIDATE',
  c.email,
  'Chào mừng bạn đến với Kiên Thành Tín',
  'Email chào mừng ứng viên mới',
  'SENT',
  NOW() - (random() * 7 || ' days')::interval,
  NOW()
FROM public.applications a
INNER JOIN public.candidates c ON a.candidate_id = c.id
LIMIT 10
ON CONFLICT DO NOTHING;

-- =============================================================================
-- Update admin user profile with better info
-- =============================================================================
UPDATE public.profiles 
SET 
  full_name = 'Admin System',
  role = 'admin',
  role_code = 'admin',
  is_active = true,
  updated_at = NOW()
WHERE email = 'andang0376435133@gmail.com';

-- =============================================================================
-- Create some master data if tables exist
-- =============================================================================
DO $$
BEGIN
  -- Add departments if table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'departments') THEN
    INSERT INTO public.departments (name, description, is_active, created_at)
    VALUES 
      ('IT', 'Phòng Công nghệ thông tin', true, NOW()),
      ('HR', 'Phòng Nhân sự', true, NOW()),
      ('Marketing', 'Phòng Marketing', true, NOW()),
      ('Sales', 'Phòng Kinh doanh', true, NOW())
    ON CONFLICT (name) DO NOTHING;
  END IF;
  
  -- Add positions if table exists  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'positions') THEN
    INSERT INTO public.positions (title, description, is_active, created_at)
    VALUES 
      ('Software Engineer', 'Lập trình viên phần mềm', true, NOW()),
      ('Product Manager', 'Quản lý sản phẩm', true, NOW()),
      ('UI/UX Designer', 'Thiết kế giao diện người dùng', true, NOW()),
      ('Data Analyst', 'Chuyên viên phân tích dữ liệu', true, NOW()),
      ('HR Specialist', 'Chuyên viên nhân sự', true, NOW())
    ON CONFLICT (title) DO NOTHING;
  END IF;
END $$;

-- =============================================================================
-- Log the test data creation
-- =============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
    INSERT INTO public.security_logs (event_type, user_id, event_data)
    VALUES ('TEST_DATA_CREATED', NULL, 
      jsonb_build_object(
        'candidates_added', (SELECT COUNT(*) FROM public.candidates),
        'applications_added', (SELECT COUNT(*) FROM public.applications),
        'email_templates_added', (SELECT COUNT(*) FROM public.email_templates),
        'timestamp', NOW(),
        'migration_version', '20250815210000'
      ));
  END IF;
END $$;
-- =============================================================================
-- ADD BASIC TEST DATA FOR DEMO
-- =============================================================================
-- This migration adds only basic data that we know exists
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
  (gen_random_uuid(), 'Hoàng Văn Em', 'hoangvanem@example.com', '0905678901', 'https://example.com/cv5.pdf', NOW(), NOW()),
  (gen_random_uuid(), 'Ngô Thị Lan', 'ngothilan@example.com', '0906789012', 'https://example.com/cv6.pdf', NOW(), NOW()),
  (gen_random_uuid(), 'Đinh Văn Nam', 'dinhvannam@example.com', '0907890123', 'https://example.com/cv7.pdf', NOW(), NOW()),
  (gen_random_uuid(), 'Bùi Thị Hoa', 'buithihoa@example.com', '0908901234', 'https://example.com/cv8.pdf', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- =============================================================================
-- Add test applications data
-- =============================================================================
INSERT INTO public.applications (id, candidate_id, status, position, department, hr_handler, interview_date, priority, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  c.id,
  (ARRAY['PENDING', 'INTERVIEW', 'ACCEPT', 'REJECT'])[floor(random() * 4 + 1)],
  (ARRAY['Software Engineer', 'Product Manager', 'UI/UX Designer', 'Data Analyst', 'HR Specialist', 'Marketing Specialist', 'Sales Executive'])[floor(random() * 7 + 1)],
  (ARRAY['IT', 'Product', 'Design', 'Analytics', 'HR', 'Marketing', 'Sales'])[floor(random() * 7 + 1)],
  'HR Team',
  NOW() + (random() * 30 || ' days')::interval,
  (ARRAY['low', 'medium', 'high'])[floor(random() * 3 + 1)],
  NOW(),
  NOW()
FROM public.candidates c
ON CONFLICT DO NOTHING;

-- =============================================================================
-- Skip adding new profiles (requires auth.users entries)
-- =============================================================================
-- Profiles require corresponding auth.users entries, skipping for now

-- =============================================================================
-- Add email logs for demonstration
-- =============================================================================
INSERT INTO public.email_logs (id, application_id, template_code, recipient_email, subject, content, status, sent_at)
SELECT 
  gen_random_uuid(),
  a.id,
  'WELCOME_CANDIDATE',
  c.email,
  'Chào mừng bạn đến với Kiên Thành Tín',
  'Cảm ơn bạn đã ứng tuyển vào vị trí ' || a.position || '. Chúng tôi sẽ xem xét và phản hồi sớm nhất.',
  'SENT',
  NOW() - (random() * 7 || ' days')::interval
FROM public.applications a
INNER JOIN public.candidates c ON a.candidate_id = c.id
LIMIT 15
ON CONFLICT DO NOTHING;

-- =============================================================================
-- Update admin user profile
-- =============================================================================
UPDATE public.profiles 
SET 
  full_name = 'Super Admin',
  role = 'admin',
  is_active = true,
  updated_at = NOW()
WHERE email = 'andang0376435133@gmail.com';

-- =============================================================================
-- Log the test data creation
-- =============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
    INSERT INTO public.security_logs (event_type, user_id, event_data)
    VALUES ('BASIC_TEST_DATA_CREATED', NULL, 
      jsonb_build_object(
        'candidates_count', (SELECT COUNT(*) FROM public.candidates),
        'applications_count', (SELECT COUNT(*) FROM public.applications),
        'profiles_count', (SELECT COUNT(*) FROM public.profiles),
        'email_logs_count', (SELECT COUNT(*) FROM public.email_logs),
        'timestamp', NOW(),
        'migration_version', '20250815220000'
      ));
  END IF;
END $$;
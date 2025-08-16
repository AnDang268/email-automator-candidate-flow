-- =============================================================================
-- ADD MINIMAL TEST DATA
-- =============================================================================
-- Only add basic candidates and applications data
-- =============================================================================

-- =============================================================================
-- Add test candidates data
-- =============================================================================
INSERT INTO public.candidates (id, full_name, email, phone, cv_url, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Nguyễn Văn An', 'nguyenvanan@example.com', '0901234567', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Trần Thị Bình', 'tranthibinh@example.com', '0902345678', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Lê Văn Cường', 'levancuong@example.com', '0903456789', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Phạm Thị Dung', 'phamthidung@example.com', '0904567890', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Hoàng Văn Em', 'hoangvanem@example.com', '0905678901', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Ngô Thị Lan', 'ngothilan@example.com', '0906789012', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Đinh Văn Nam', 'dinhvannam@example.com', '0907890123', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Bùi Thị Hoa', 'buithihoa@example.com', '0908901234', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Võ Văn Khang', 'vovankhang@example.com', '0909012345', NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Đặng Thị Mai', 'dangthimai@example.com', '0900123456', NULL, NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- =============================================================================
-- Add test applications data  
-- =============================================================================
INSERT INTO public.applications (id, candidate_id, status, position, department, hr_handler, priority, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  c.id,
  (ARRAY['PENDING', 'INTERVIEW', 'ACCEPT', 'REJECT'])[floor(random() * 4 + 1)],
  (ARRAY['Software Engineer', 'Product Manager', 'UI/UX Designer', 'Data Analyst', 'HR Specialist'])[floor(random() * 5 + 1)],
  (ARRAY['IT', 'Product', 'Design', 'Analytics', 'HR'])[floor(random() * 5 + 1)],
  'HR Team',
  (ARRAY['low', 'medium', 'high'])[floor(random() * 3 + 1)],
  NOW(),
  NOW()
FROM public.candidates c
WHERE c.email LIKE '%@example.com'
ON CONFLICT DO NOTHING;

-- =============================================================================
-- Update admin user profile with better display name
-- =============================================================================
UPDATE public.profiles 
SET 
  full_name = 'Administrator',
  updated_at = NOW()
WHERE email = 'andang0376435133@gmail.com';
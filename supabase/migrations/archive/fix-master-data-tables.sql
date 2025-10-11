-- Fix Master Data Tables Script
-- This script ensures all master data tables exist and have proper data

-- 1. Create candidate_sources table if not exists
CREATE TABLE IF NOT EXISTS public.candidate_sources (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  label VARCHAR(255) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create gender_options table if not exists  
CREATE TABLE IF NOT EXISTS public.gender_options (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  label VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Create location_options table if not exists
CREATE TABLE IF NOT EXISTS public.location_options (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  label VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Enable RLS for all tables (if not already enabled)
ALTER TABLE public.candidate_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gender_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_options ENABLE ROW LEVEL SECURITY;

-- 5. Create RLS policies for candidate_sources (drop existing if any)
DROP POLICY IF EXISTS "candidate_sources_select_policy" ON public.candidate_sources;
DROP POLICY IF EXISTS "candidate_sources_modify_policy" ON public.candidate_sources;

CREATE POLICY "candidate_sources_select_policy" 
ON public.candidate_sources 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "candidate_sources_modify_policy" 
ON public.candidate_sources 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- 6. Create RLS policies for gender_options (drop existing if any)
DROP POLICY IF EXISTS "gender_options_select_policy" ON public.gender_options;
DROP POLICY IF EXISTS "gender_options_modify_policy" ON public.gender_options;

CREATE POLICY "gender_options_select_policy" 
ON public.gender_options 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "gender_options_modify_policy" 
ON public.gender_options 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- 7. Create RLS policies for location_options (drop existing if any)
DROP POLICY IF EXISTS "location_options_select_policy" ON public.location_options;
DROP POLICY IF EXISTS "location_options_modify_policy" ON public.location_options;

CREATE POLICY "location_options_select_policy" 
ON public.location_options 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "location_options_modify_policy" 
ON public.location_options 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- 8. Insert default candidate sources
INSERT INTO public.candidate_sources (code, label, description, is_active, sort_order) VALUES
('WEBSITE', 'Trang web công ty', 'Ứng viên nộp đơn qua website công ty', true, 1),
('LINKEDIN', 'LinkedIn', 'Tìm kiếm và tuyển dụng qua LinkedIn', true, 2),
('FACEBOOK', 'Facebook', 'Tuyển dụng qua Facebook và các nhóm việc làm', true, 3),
('JOB_PORTAL', 'Cổng việc làm', 'VietnamWorks, TopCV, JobStreet và các trang tuyển dụng', true, 4),
('REFERRAL', 'Giới thiệu', 'Nhân viên hiện tại giới thiệu ứng viên', true, 5),
('HEADHUNT', 'Headhunt', 'Tìm kiếm và tiếp cận ứng viên chủ động', true, 6),
('CV_UPLOAD', 'Upload CV', 'Ứng viên upload CV trực tiếp vào hệ thống', true, 7),
('AI_IMPORT', 'AI Import', 'Import CV tự động bằng AI và xử lý thông minh', true, 8),
('WALK_IN', 'Walk-in', 'Ứng viên đến trực tiếp văn phòng', true, 9),
('EVENT', 'Sự kiện tuyển dụng', 'Job fair, career talk và các sự kiện tuyển dụng', true, 10),
('OTHER', 'Khác', 'Các nguồn khác không được liệt kê', true, 99)
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();

-- 9. Insert default gender options
INSERT INTO public.gender_options (code, label, sort_order) VALUES
('male', 'Nam', 1),
('female', 'Nữ', 2),
('other', 'Khác', 3)
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();

-- 10. Insert default location options
INSERT INTO public.location_options (code, label, sort_order) VALUES
('hanoi', 'Hà Nội', 1),
('hcm', 'Hồ Chí Minh', 2),
('danang', 'Đà Nẵng', 3),
('haiphong', 'Hải Phòng', 4),
('cantho', 'Cần Thơ', 5),
('nhatrang', 'Nha Trang', 6),
('hue', 'Huế', 7),
('vungtau', 'Vũng Tàu', 8),
('dalat', 'Đà Lạt', 9),
('other', 'Khác', 99)
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();

-- 11. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_candidate_sources_code ON public.candidate_sources(code);
CREATE INDEX IF NOT EXISTS idx_candidate_sources_active ON public.candidate_sources(is_active);
CREATE INDEX IF NOT EXISTS idx_candidate_sources_sort ON public.candidate_sources(sort_order);

CREATE INDEX IF NOT EXISTS idx_gender_options_code ON public.gender_options(code);
CREATE INDEX IF NOT EXISTS idx_gender_options_active ON public.gender_options(is_active);

CREATE INDEX IF NOT EXISTS idx_location_options_code ON public.location_options(code);
CREATE INDEX IF NOT EXISTS idx_location_options_active ON public.location_options(is_active);

-- 12. Create update trigger for updated_at (if not exists)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop existing triggers and recreate to avoid conflicts
DROP TRIGGER IF EXISTS update_candidate_sources_updated_at ON public.candidate_sources;
DROP TRIGGER IF EXISTS update_gender_options_updated_at ON public.gender_options;
DROP TRIGGER IF EXISTS update_location_options_updated_at ON public.location_options;

CREATE TRIGGER update_candidate_sources_updated_at 
  BEFORE UPDATE ON public.candidate_sources 
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE TRIGGER update_gender_options_updated_at 
  BEFORE UPDATE ON public.gender_options 
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE TRIGGER update_location_options_updated_at 
  BEFORE UPDATE ON public.location_options 
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- 13. Show final status
SELECT 
  'candidate_sources' as table_name,
  COUNT(*) as record_count,
  COUNT(CASE WHEN is_active THEN 1 END) as active_count
FROM public.candidate_sources

UNION ALL

SELECT 
  'gender_options' as table_name,
  COUNT(*) as record_count,
  COUNT(CASE WHEN is_active THEN 1 END) as active_count
FROM public.gender_options

UNION ALL

SELECT 
  'location_options' as table_name,
  COUNT(*) as record_count,
  COUNT(CASE WHEN is_active THEN 1 END) as active_count
FROM public.location_options;
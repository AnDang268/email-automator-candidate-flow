-- Create candidate_sources table if not exists
-- This ensures we have a proper source management system

-- Create candidate_sources table
CREATE TABLE IF NOT EXISTS candidate_sources (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  label VARCHAR(255) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add updated_at column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'candidate_sources' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE candidate_sources ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  END IF;
END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_candidate_sources_code ON candidate_sources(code);
CREATE INDEX IF NOT EXISTS idx_candidate_sources_active ON candidate_sources(is_active);
CREATE INDEX IF NOT EXISTS idx_candidate_sources_sort ON candidate_sources(sort_order);

-- Insert standard candidate sources
INSERT INTO candidate_sources (code, label, description, is_active, sort_order) VALUES
('WEBSITE', 'Trang web công ty', 'Ứng viên nộp đơn qua website công ty', true, 1),
('LINKEDIN', 'LinkedIn', 'Tìm kiếm và tuyển dụng qua LinkedIn', true, 2),
('FACEBOOK', 'Facebook', 'Tuyển dụng qua Facebook và các nhóm việc làm', true, 3),
('JOB_PORTAL', 'Cổng việc làm', 'VietnamWorks, TopCV, JobStreet và các trang tuyển dụng', true, 4),
('REFERRAL', 'Giới thiệu', 'Nhân viên hiện tại giới thiệu ứng viên', true, 5),
('HEADHUNT', 'Headhunt', 'Tìm kiếm và tiếp cận ứng viên chủ động', true, 6),
('CV_UPLOAD', 'Upload CV', 'Ứng viên upload CV trực tiếp vào hệ thống', true, 7),
('AI_IMPORT', 'AI Import', 'Import CV tự động bằng AI và xử lý thông minh', true, 8),
('ENHANCED_IMPORT', 'Enhanced Import', 'Import CV nâng cao với xử lý ngôn ngữ đặc biệt', true, 9),
('WALK_IN', 'Walk-in', 'Ứng viên đến trực tiếp văn phòng', true, 10),
('EVENT', 'Sự kiện tuyển dụng', 'Job fair, career talk và các sự kiện tuyển dụng', true, 11),
('OTHER', 'Khác', 'Các nguồn khác không được liệt kê', true, 99)
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  sort_order = EXCLUDED.sort_order;

-- Update existing candidates to use valid source codes
UPDATE candidates 
SET source = 'OTHER' 
WHERE source IS NULL OR source = '' OR source NOT IN (
  SELECT code FROM candidate_sources WHERE is_active = true
);

-- Add foreign key constraint if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'fk_candidates_source' 
    AND table_name = 'candidates'
  ) THEN
    ALTER TABLE candidates 
    ADD CONSTRAINT fk_candidates_source 
    FOREIGN KEY (source) REFERENCES candidate_sources(code);
  END IF;
END $$;
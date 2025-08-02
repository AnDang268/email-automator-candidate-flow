-- Fix candidate_sources policy error and ensure complete setup
-- This fixes: ERROR: 42710: policy "candidate_sources_select_consolidated" for table "candidate_sources" already exists

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "candidate_sources_select_consolidated" ON public.candidate_sources;
DROP POLICY IF EXISTS "candidate_sources_modify_consolidated" ON public.candidate_sources;

-- Create/recreate candidate_sources table safely
CREATE TABLE IF NOT EXISTS public.candidate_sources (
  id INTEGER NOT NULL DEFAULT nextval('candidate_sources_id_seq'::regclass) PRIMARY KEY,
  code VARCHAR NOT NULL UNIQUE,
  label VARCHAR NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create sequence if not exists
CREATE SEQUENCE IF NOT EXISTS candidate_sources_id_seq;

-- Enable RLS
ALTER TABLE public.candidate_sources ENABLE ROW LEVEL SECURITY;

-- Recreate policies
CREATE POLICY "candidate_sources_select_consolidated" 
ON public.candidate_sources 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "candidate_sources_modify_consolidated" 
ON public.candidate_sources 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Insert/update candidate sources with conflict resolution
INSERT INTO public.candidate_sources (code, label, description, sort_order) VALUES
('WEBSITE', 'Website', 'Ứng viên từ website công ty', 1),
('LINKEDIN', 'LinkedIn', 'Ứng viên từ LinkedIn', 2),
('FACEBOOK', 'Facebook', 'Ứng viên từ Facebook', 3),
('REFERRAL', 'Giới thiệu', 'Ứng viên được giới thiệu', 4),
('JOB_BOARD', 'Job Board', 'Ứng viên từ các trang tuyển dụng', 5),
('RECRUITER', 'Recruiter', 'Ứng viên từ headhunter', 6),
('EVENT', 'Sự kiện', 'Ứng viên gặp tại sự kiện', 7),
('OTHER', 'Khác', 'Nguồn khác', 8),
-- Enhanced import sources
('import', 'File Import', 'Import từ CSV/Excel/JSON', 9),
('pdf_fallback', 'PDF Fallback', 'PDF import với fallback processing', 10),
('cv_upload', 'CV Upload', 'Upload CV trực tiếp', 11),
('enhanced_import', 'Enhanced AI Import', 'Import với AI processing', 12)
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;

-- Add foreign key constraint safely
DO $$ 
BEGIN
    -- Drop existing constraint if exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_candidates_source'
        AND table_name = 'candidates'
    ) THEN
        ALTER TABLE public.candidates DROP CONSTRAINT fk_candidates_source;
    END IF;
    
    -- Add the constraint
    ALTER TABLE public.candidates 
    ADD CONSTRAINT fk_candidates_source 
    FOREIGN KEY (source) REFERENCES public.candidate_sources(code);
    
EXCEPTION 
    WHEN others THEN
        -- Log the error but continue
        RAISE NOTICE 'Could not add foreign key constraint: %', SQLERRM;
END $$;

-- Grant necessary permissions
GRANT SELECT ON public.candidate_sources TO authenticated;
GRANT ALL ON public.candidate_sources TO service_role; 
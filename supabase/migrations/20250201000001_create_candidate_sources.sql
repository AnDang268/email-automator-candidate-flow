-- Create candidate_sources table and fix foreign key constraint
-- This fixes the error: Key (source)=(pdf_fallback) is not present in table "candidate_sources"

-- Create sequence first
CREATE SEQUENCE IF NOT EXISTS candidate_sources_id_seq;

-- Create candidate sources table
CREATE TABLE IF NOT EXISTS public.candidate_sources (
  id INTEGER NOT NULL DEFAULT nextval('candidate_sources_id_seq'::regclass) PRIMARY KEY,
  code VARCHAR NOT NULL UNIQUE,
  label VARCHAR NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.candidate_sources ENABLE ROW LEVEL SECURITY;

-- Create policies for candidate sources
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

-- Insert default candidate sources + enhanced import sources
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
ON CONFLICT (code) DO NOTHING;

-- Add foreign key constraint if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_candidates_source'
    ) THEN
        ALTER TABLE public.candidates 
        ADD CONSTRAINT fk_candidates_source 
        FOREIGN KEY (source) REFERENCES public.candidate_sources(code);
    END IF;
END $$; 
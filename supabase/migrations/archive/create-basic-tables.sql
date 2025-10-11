-- ============================================================================
-- BASIC TABLES SETUP FOR DEMO
-- ============================================================================
-- This creates minimal tables needed for CRUD operations demo

-- Enable UUID extension if not exists
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. CANDIDATES TABLE ENHANCEMENTS
-- ============================================================================

-- Check if candidates table exists and add missing columns
DO $$
BEGIN
    -- Add columns if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='position_applied') THEN
        ALTER TABLE public.candidates ADD COLUMN position_applied TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='status') THEN
        ALTER TABLE public.candidates ADD COLUMN status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'INTERVIEW', 'ACCEPTED', 'REJECTED'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='experience_years') THEN
        ALTER TABLE public.candidates ADD COLUMN experience_years INTEGER;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='education_level') THEN
        ALTER TABLE public.candidates ADD COLUMN education_level TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='location') THEN
        ALTER TABLE public.candidates ADD COLUMN location TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='salary_expectation') THEN
        ALTER TABLE public.candidates ADD COLUMN salary_expectation DECIMAL(12,2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='interview_date') THEN
        ALTER TABLE public.candidates ADD COLUMN interview_date TIMESTAMP WITH TIME ZONE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='notes') THEN
        ALTER TABLE public.candidates ADD COLUMN notes TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='resume_url') THEN
        ALTER TABLE public.candidates ADD COLUMN resume_url TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='skills') THEN
        ALTER TABLE public.candidates ADD COLUMN skills TEXT[];
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='source_id') THEN
        ALTER TABLE public.candidates ADD COLUMN source_id UUID REFERENCES public.candidate_sources(id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='created_by') THEN
        ALTER TABLE public.candidates ADD COLUMN created_by UUID REFERENCES public.profiles(id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='created_at') THEN
        ALTER TABLE public.candidates ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT now();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidates' AND column_name='updated_at') THEN
        ALTER TABLE public.candidates ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();
    END IF;
END
$$;

-- ============================================================================
-- 2. CANDIDATE_SOURCES TABLE ENHANCEMENTS  
-- ============================================================================

DO $$
BEGIN
    -- Add columns if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidate_sources' AND column_name='source_type') THEN
        ALTER TABLE public.candidate_sources ADD COLUMN source_type TEXT DEFAULT 'OTHER' CHECK (source_type IN ('WEBSITE', 'SOCIAL_MEDIA', 'REFERRAL', 'AGENCY', 'EVENT', 'OTHER'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidate_sources' AND column_name='website_url') THEN
        ALTER TABLE public.candidate_sources ADD COLUMN website_url TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidate_sources' AND column_name='contact_info') THEN
        ALTER TABLE public.candidate_sources ADD COLUMN contact_info TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidate_sources' AND column_name='priority') THEN
        ALTER TABLE public.candidate_sources ADD COLUMN priority INTEGER DEFAULT 1;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidate_sources' AND column_name='created_by') THEN
        ALTER TABLE public.candidate_sources ADD COLUMN created_by UUID REFERENCES public.profiles(id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidate_sources' AND column_name='created_at') THEN
        ALTER TABLE public.candidate_sources ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT now();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='candidate_sources' AND column_name='updated_at') THEN
        ALTER TABLE public.candidate_sources ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();
    END IF;
END
$$;

-- ============================================================================
-- 3. VOTING TABLES (Basic Structure)
-- ============================================================================

-- Create vote_sessions table if not exists
CREATE TABLE IF NOT EXISTS public.vote_sessions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    session_name TEXT NOT NULL,
    description TEXT,
    start_time TIMESTAMP WITH TIME ZONE,
    end_time TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'CLOSED')),
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create votes table if not exists
CREATE TABLE IF NOT EXISTS public.votes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    session_id UUID REFERENCES public.vote_sessions(id) ON DELETE CASCADE,
    candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE,
    voter_id UUID REFERENCES public.profiles(id),
    score INTEGER CHECK (score >= 1 AND score <= 10),
    comments TEXT,
    voted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(session_id, candidate_id, voter_id)
);

-- ============================================================================
-- 4. SIMPLIFIED ASSET MANAGEMENT (Basic Version)
-- ============================================================================

-- Create basic assets table
CREATE TABLE IF NOT EXISTS public.basic_assets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    asset_code TEXT UNIQUE NOT NULL,
    asset_name TEXT NOT NULL,
    category TEXT DEFAULT 'OTHER',
    department TEXT,
    status TEXT DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'RETIRED')),
    condition TEXT DEFAULT 'GOOD' CHECK (condition IN ('NEW', 'GOOD', 'FAIR', 'POOR')),
    purchase_date DATE,
    purchase_price DECIMAL(15,2),
    assigned_to UUID REFERENCES public.profiles(id),
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 5. GRANT PERMISSIONS
-- ============================================================================

-- Grant permissions on new/updated tables
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vote_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.votes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.basic_assets TO authenticated;

-- Grant usage on sequences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================================
-- 6. BASIC RLS POLICIES
-- ============================================================================

-- Enable RLS
ALTER TABLE public.vote_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;  
ALTER TABLE public.basic_assets ENABLE ROW LEVEL SECURITY;

-- RLS Policies for vote_sessions
CREATE POLICY "vote_sessions_select" ON public.vote_sessions FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    auth.uid() IS NOT NULL
);

CREATE POLICY "vote_sessions_insert" ON public.vote_sessions FOR INSERT WITH CHECK (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
    ))
);

-- RLS Policies for votes
CREATE POLICY "votes_select" ON public.votes FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    auth.uid() IS NOT NULL
);

CREATE POLICY "votes_insert" ON public.votes FOR INSERT WITH CHECK (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND voter_id = auth.uid())
);

-- RLS Policies for basic_assets
CREATE POLICY "basic_assets_select" ON public.basic_assets FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    auth.uid() IS NOT NULL
);

CREATE POLICY "basic_assets_insert" ON public.basic_assets FOR INSERT WITH CHECK (
    (auth.jwt() ->> 'role') = 'service_role' OR
    auth.uid() IS NOT NULL
);

CREATE POLICY "basic_assets_update" ON public.basic_assets FOR UPDATE USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        created_by = auth.uid() OR
        assigned_to = auth.uid() OR
        (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
    ))
);

-- ============================================================================
-- 7. SAMPLE DATA INSERT
-- ============================================================================

-- Insert sample candidate sources if table is empty
INSERT INTO public.candidate_sources (name, code, label, description, source_type, is_active, priority, created_at, updated_at)
SELECT * FROM (VALUES
    ('LinkedIn', 'LINKEDIN', 'LinkedIn', 'Professional networking platform', 'SOCIAL_MEDIA', true, 1, now(), now()),
    ('Company Website', 'WEBSITE', 'Website', 'Direct applications through company website', 'WEBSITE', true, 2, now(), now()),
    ('Referral Program', 'REFERRAL', 'Referral', 'Employee and client referrals', 'REFERRAL', true, 3, now(), now()),
    ('Job Fairs', 'JOB_FAIR', 'Job Fair', 'Career fairs and recruitment events', 'EVENT', true, 4, now(), now()),
    ('Recruitment Agency', 'AGENCY', 'Agency', 'Third-party recruitment agencies', 'AGENCY', true, 5, now(), now())
) AS t(name, code, label, description, source_type, is_active, priority, created_at, updated_at)
WHERE NOT EXISTS (SELECT 1 FROM public.candidate_sources WHERE code = t.code);

-- Comment on tables
COMMENT ON TABLE public.vote_sessions IS 'Voting sessions for candidate evaluation';
COMMENT ON TABLE public.votes IS 'Individual votes cast in voting sessions';
COMMENT ON TABLE public.basic_assets IS 'Basic asset management (simplified version)';

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Basic tables setup completed successfully!';
    RAISE NOTICE 'Created/Updated: candidates, candidate_sources, vote_sessions, votes, basic_assets';
END
$$;
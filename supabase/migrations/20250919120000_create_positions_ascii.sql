-- ============================================================================
-- CREATE POSITIONS SYSTEM TABLES - ASCII ONLY VERSION
-- ============================================================================

-- ==========================================================================
-- 1. CREATE COMPANY_CONTACTS TABLE
-- ==========================================================================

CREATE TABLE IF NOT EXISTS public.company_contacts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

    -- Employee info
    employee_code VARCHAR(20) UNIQUE,
    full_name TEXT NOT NULL,
    position_title TEXT NOT NULL,

    -- Contact info
    email TEXT NOT NULL,
    phone TEXT,
    extension TEXT,

    -- Department link
    department_id INTEGER REFERENCES public.departments(id),

    -- Email system roles
    can_be_hr_contact BOOLEAN DEFAULT false,
    can_be_interviewer BOOLEAN DEFAULT false,
    can_send_emails BOOLEAN DEFAULT false,

    -- Email signature template
    email_signature_template TEXT,

    -- Status
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_company_contacts_department ON public.company_contacts(department_id);
CREATE INDEX IF NOT EXISTS idx_company_contacts_employee_code ON public.company_contacts(employee_code);
CREATE INDEX IF NOT EXISTS idx_company_contacts_hr_contact ON public.company_contacts(can_be_hr_contact) WHERE can_be_hr_contact = true;
CREATE INDEX IF NOT EXISTS idx_company_contacts_interviewer ON public.company_contacts(can_be_interviewer) WHERE can_be_interviewer = true;

-- ==========================================================================
-- 2. CREATE POSITIONS TABLE
-- ==========================================================================

CREATE TABLE IF NOT EXISTS public.positions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

    -- Position basic info
    position_code VARCHAR(50) UNIQUE NOT NULL,
    position_name TEXT NOT NULL,
    description TEXT,
    requirements TEXT,
    benefits TEXT,

    -- Department link
    department_id INTEGER REFERENCES public.departments(id),

    -- HR CONTACT - following HR email rules
    hr_contact_id UUID REFERENCES public.company_contacts(id),
    hr_manager_name TEXT DEFAULT 'Tran Thuy Ngoc',
    hr_manager_title TEXT DEFAULT 'Truong bo phan Hanh chinh - Nhan su',
    hr_manager_email TEXT DEFAULT 'nhansu@kienthanhtin.com',
    hr_manager_phone TEXT DEFAULT '0919 534 349',

    -- INTERVIEWER
    interviewer_id UUID REFERENCES public.company_contacts(id),
    default_interview_location TEXT DEFAULT 'Van phong cong ty',
    interview_duration_minutes INTEGER DEFAULT 60,
    interview_type TEXT DEFAULT 'in_person' CHECK (interview_type IN ('in_person', 'online', 'phone', 'hybrid')),

    -- COMPANY INFO - following email signature rules
    company_name TEXT DEFAULT 'CONG TY TNHH KIEN THANH TIN',
    company_full_name TEXT DEFAULT 'CONG TY TRACH NHIEM HUU HAN KIEN THANH TIN',
    company_address TEXT DEFAULT '30 duong so 5, Phuong 11, Quan 6, TPHCM',
    company_branch_address TEXT DEFAULT '66 An Duong Vuong, Phuong An Lac A, Quan Binh Tan, TP Ho Chi Minh',
    company_tax_code TEXT DEFAULT '0311814107',
    company_phone TEXT DEFAULT '(028) 3751 9135',
    company_email TEXT DEFAULT 'nhansu@kienthanhtin.com',
    company_website TEXT DEFAULT 'kienthanhtin.com',

    -- LOGO - following signature table format
    company_logo_url TEXT DEFAULT '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png',

    -- Recruitment info
    salary_range_min NUMERIC,
    salary_range_max NUMERIC,
    salary_currency TEXT DEFAULT 'VND',
    job_type TEXT DEFAULT 'full_time' CHECK (job_type IN ('full_time', 'part_time', 'contract', 'internship')),
    work_location TEXT DEFAULT 'Van phong cong ty',
    is_remote_allowed BOOLEAN DEFAULT false,

    -- Recruitment status
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'closed', 'draft', 'deleted')),
    priority INTEGER DEFAULT 1, -- 1=low, 2=normal, 3=high, 4=urgent
    published_at TIMESTAMP WITH TIME ZONE,
    closing_date TIMESTAMP WITH TIME ZONE,

    -- Management
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id),

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes for positions
CREATE INDEX IF NOT EXISTS idx_positions_department ON public.positions(department_id);
CREATE INDEX IF NOT EXISTS idx_positions_code ON public.positions(position_code);
CREATE INDEX IF NOT EXISTS idx_positions_status ON public.positions(status);
CREATE INDEX IF NOT EXISTS idx_positions_priority ON public.positions(priority);
CREATE INDEX IF NOT EXISTS idx_positions_hr_contact ON public.positions(hr_contact_id);
CREATE INDEX IF NOT EXISTS idx_positions_interviewer ON public.positions(interviewer_id);

-- ==========================================================================
-- 3. ENABLE ROW LEVEL SECURITY
-- ==========================================================================

ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;

-- ==========================================================================
-- 4. CREATE RLS POLICIES
-- ==========================================================================

-- Company Contacts RLS Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'company_contacts'
        AND policyname = 'Users can view active company contacts'
    ) THEN
        CREATE POLICY "Users can view active company contacts"
            ON public.company_contacts FOR SELECT
            TO authenticated
            USING (is_active = true);
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'company_contacts'
        AND policyname = 'Admins can manage all company contacts'
    ) THEN
        CREATE POLICY "Admins can manage all company contacts"
            ON public.company_contacts FOR ALL
            TO authenticated
            USING (
                EXISTS (
                    SELECT 1 FROM public.profiles
                    WHERE id = auth.uid()
                    AND role IN ('admin', 'super_admin')
                )
            );
    END IF;
END
$$;

-- Positions RLS Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'positions'
        AND policyname = 'Users can view active positions'
    ) THEN
        CREATE POLICY "Users can view active positions"
            ON public.positions FOR SELECT
            TO authenticated
            USING (status IN ('active', 'paused'));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'positions'
        AND policyname = 'HR can manage positions'
    ) THEN
        CREATE POLICY "HR can manage positions"
            ON public.positions FOR ALL
            TO authenticated
            USING (
                EXISTS (
                    SELECT 1 FROM public.profiles
                    WHERE id = auth.uid()
                    AND role IN ('hr', 'admin', 'super_admin')
                )
            );
    END IF;
END
$$;

-- ==========================================================================
-- 5. SAMPLE DATA
-- ==========================================================================

-- Insert sample HR contact
INSERT INTO public.company_contacts (
    employee_code, full_name, position_title, email, phone,
    department_id, can_be_hr_contact, can_send_emails, is_active, sort_order
) VALUES (
    'HR001',
    'Tran Thuy Ngoc',
    'Truong bo phan Hanh chinh - Nhan su',
    'nhansu@kienthanhtin.com',
    '0919 534 349',
    2, -- HR Department
    true,
    true,
    true,
    1
) ON CONFLICT (employee_code) DO NOTHING;

-- Insert sample interviewer
INSERT INTO public.company_contacts (
    employee_code, full_name, position_title, email, phone,
    department_id, can_be_interviewer, can_send_emails, is_active, sort_order
) VALUES (
    'IT001',
    'Nguyen Van A',
    'Truong phong IT',
    'it@kienthanhtin.com',
    '(028) 3751 9135',
    1, -- IT Department
    true,
    true,
    true,
    2
) ON CONFLICT (employee_code) DO NOTHING;

-- Insert sample position
INSERT INTO public.positions (
    position_code, position_name, description, department_id,
    hr_contact_id, interviewer_id,
    salary_range_min, salary_range_max,
    status, priority
)
SELECT
    'DEV001',
    'Lap trinh vien Frontend React',
    'Phat trien giao dien nguoi dung su dung React, TypeScript va cac cong nghe frontend hien dai',
    1, -- IT Department
    hr.id,
    it.id,
    15000000,
    25000000,
    'active',
    3
FROM
    (SELECT id FROM public.company_contacts WHERE employee_code = 'HR001') hr,
    (SELECT id FROM public.company_contacts WHERE employee_code = 'IT001') it
ON CONFLICT (position_code) DO NOTHING;

-- ==========================================================================
-- GRANT PERMISSIONS
-- ==========================================================================

GRANT ALL ON public.company_contacts TO authenticated;
GRANT ALL ON public.positions TO authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
-- Create company_contacts table for HR management
-- Purpose: Store company contact information and interviewer details

CREATE TABLE IF NOT EXISTS public.company_contacts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    position_code TEXT,
    position_title TEXT,
    department TEXT,
    is_interviewer BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_company_contacts_email ON public.company_contacts(email);
CREATE INDEX IF NOT EXISTS idx_company_contacts_position_code ON public.company_contacts(position_code);
CREATE INDEX IF NOT EXISTS idx_company_contacts_is_interviewer ON public.company_contacts(is_interviewer);
CREATE INDEX IF NOT EXISTS idx_company_contacts_is_active ON public.company_contacts(is_active);

-- Enable RLS
ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view company_contacts" ON public.company_contacts
FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert company_contacts" ON public.company_contacts
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update company_contacts" ON public.company_contacts
FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete company_contacts" ON public.company_contacts
FOR DELETE USING (auth.role() = 'authenticated');

-- Insert sample data for testing
INSERT INTO public.company_contacts (full_name, email, phone, position_code, position_title, department, is_interviewer, is_active)
VALUES 
    ('Nguyễn Văn A', 'hr.manager@company.com', '0901234567', 'HR_MGR', 'HR Manager', 'Human Resources', true, true),
    ('Trần Thị B', 'tech.lead@company.com', '0987654321', 'TECH_LEAD', 'Technical Lead', 'Engineering', true, true),
    ('Lê Văn C', 'pm@company.com', '0912345678', 'PM', 'Project Manager', 'Product', true, true),
    ('Phạm Thị D', 'recruiter@company.com', '0976543210', 'RECRUITER', 'Recruiter', 'Human Resources', false, true)
ON CONFLICT (email) DO NOTHING;

-- Verify table creation
SELECT COUNT(*) as total_contacts FROM public.company_contacts;
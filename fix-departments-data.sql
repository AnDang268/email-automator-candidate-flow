-- ==========================================
-- FIX DEPARTMENTS DATA TO MATCH COMPANY_CONTACTS
-- ==========================================

-- 1. Create departments table if not exists
CREATE TABLE IF NOT EXISTS public.departments (
    id serial PRIMARY KEY,
    name text NOT NULL,
    code text,
    is_active boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- 2. Insert departments matching company_contacts data
INSERT INTO public.departments (id, name, code, is_active, sort_order) VALUES
(1, 'Phòng Công nghệ thông tin', 'IT', true, 1),
(2, 'Phòng Nhân sự', 'HR', true, 2),
(3, 'Phòng Kinh doanh', 'SALES', true, 3),
(4, 'Phòng Marketing', 'MARKETING', true, 4),
(5, 'Phòng Tài chính', 'FINANCE', true, 5),
(6, 'Phòng Vận hành', 'OPERATIONS', true, 6),
(7, 'Kho', 'WAREHOUSE', true, 7)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    code = EXCLUDED.code,
    is_active = EXCLUDED.is_active,
    sort_order = EXCLUDED.sort_order,
    updated_at = now();

-- 3. Reset sequence to handle any gaps
SELECT setval(pg_get_serial_sequence('departments', 'id'), COALESCE(MAX(id), 1)) FROM departments;

-- 4. Enable RLS and create policies
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to read departments
CREATE POLICY "Allow authenticated users to read departments" ON public.departments
    FOR SELECT USING (auth.role() = 'authenticated');

-- Policy for admins to manage departments
CREATE POLICY "Allow admins to manage departments" ON public.departments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role_code IN ('super_admin', 'hr_admin', 'admin')
        )
    );

-- 5. Grant permissions
GRANT SELECT ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
GRANT USAGE, SELECT ON SEQUENCE departments_id_seq TO authenticated;
GRANT ALL ON SEQUENCE departments_id_seq TO service_role;

-- 6. Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_departments_updated_at ON public.departments;
CREATE TRIGGER update_departments_updated_at
    BEFORE UPDATE ON public.departments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 7. Verify the data
SELECT 'Departments created:' as message, count(*) as count FROM departments WHERE is_active = true;
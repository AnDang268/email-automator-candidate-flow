-- =============================================================================
-- Migration: Create BOD Quarterly Reporting System Tables
-- Created: 2026-04-17
-- =============================================================================

-- 1. Create Role Groups and Roles if not exist
DO $$
BEGIN
    -- Ensure Management group exists
    IF NOT EXISTS (SELECT 1 FROM public.role_groups WHERE name = 'Ban giám đốc') THEN
        INSERT INTO public.role_groups (name, description, color, icon, is_system) 
        VALUES ('Ban giám đốc', 'Nhóm quyền dành cho Ban giám đốc và quản lý cấp cao', '#9333EA', 'Crown', true);
    END IF;

    -- Add BOD Role
    IF NOT EXISTS (SELECT 1 FROM public.roles WHERE code = 'bod') THEN
        INSERT INTO public.roles (code, name, description, is_active, permissions, role_group_id, color)
        VALUES ('bod', 'Board of Directors', 'Ban Giám Đốc - Toàn quyền xem báo cáo và feedback', true, '{}'::jsonb, 
               (SELECT id FROM public.role_groups WHERE name = 'Ban giám đốc' LIMIT 1), '#9333EA');
    END IF;

    -- Add Department Manager Role
    IF NOT EXISTS (SELECT 1 FROM public.roles WHERE code = 'dept_manager') THEN
        INSERT INTO public.roles (code, name, description, is_active, permissions, role_group_id, color)
        VALUES ('dept_manager', 'Department Manager', 'Trưởng bộ phận - Tạo và quản lý báo cáo quý', true, '{}'::jsonb, 
               (SELECT id FROM public.role_groups WHERE name = 'Ban giám đốc' LIMIT 1), '#2563EB');
    END IF;
END $$;

-- 2. Create Reports Table
CREATE TABLE IF NOT EXISTS public.bod_quarterly_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id TEXT REFERENCES public.departments(code) ON DELETE SET NULL,
    manager_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
    quarter INTEGER NOT NULL CHECK (quarter BETWEEN 1 AND 4),
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SUBMITTED', 'REVIEWED', 'COMPLETED')),
    summary TEXT,
    challenges TEXT,
    solutions TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    submitted_at TIMESTAMPTZ
);

-- 3. Create Tasks Table
CREATE TABLE IF NOT EXISTS public.bod_quarterly_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES public.bod_quarterly_reports(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    progress INTEGER DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    status TEXT DEFAULT 'TODO' CHECK (status IN ('TODO', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD')),
    priority TEXT DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    due_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create Feedback Table
CREATE TABLE IF NOT EXISTS public.bod_report_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES public.bod_quarterly_reports(id) ON DELETE CASCADE,
    reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Enable RLS
ALTER TABLE public.bod_quarterly_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bod_quarterly_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bod_report_feedback ENABLE ROW LEVEL SECURITY;

-- 6. Policies (using DO blocks for safety)
DO $$
BEGIN
    -- Reports policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bod_quarterly_reports' AND policyname = 'BOD/Admin view all reports') THEN
        CREATE POLICY "BOD/Admin view all reports" ON public.bod_quarterly_reports 
        FOR SELECT TO authenticated 
        USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('admin', 'super_admin', 'bod') OR EXISTS (SELECT 1 FROM roles r JOIN user_roles ur ON ur.role_code = r.code WHERE ur.user_id = auth.uid() AND r.code = 'bod'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bod_quarterly_reports' AND policyname = 'Managers view/manage own reports') THEN
        CREATE POLICY "Managers view/manage own reports" ON public.bod_quarterly_reports
        FOR ALL TO authenticated
        USING (manager_id = auth.uid() OR auth.jwt() -> 'user_metadata' ->> 'role' IN ('admin', 'super_admin'));
    END IF;

    -- Tasks policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bod_quarterly_tasks' AND policyname = 'Task access based on report access') THEN
        CREATE POLICY "Task access based on report access" ON public.bod_quarterly_tasks
        FOR ALL TO authenticated
        USING (EXISTS (SELECT 1 FROM public.bod_quarterly_reports r WHERE r.id = report_id));
    END IF;

    -- Feedback policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bod_report_feedback' AND policyname = 'BOD/Admin manage feedback') THEN
        CREATE POLICY "BOD/Admin manage feedback" ON public.bod_report_feedback
        FOR ALL TO authenticated
        USING (auth.jwt() -> 'user_metadata' ->> 'role' IN ('admin', 'super_admin', 'bod'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bod_report_feedback' AND policyname = 'Managers read feedback') THEN
        CREATE POLICY "Managers read feedback" ON public.bod_report_feedback
        FOR SELECT TO authenticated
        USING (EXISTS (SELECT 1 FROM public.bod_quarterly_reports r WHERE r.id = report_id AND (r.manager_id = auth.uid() OR auth.jwt() -> 'user_metadata' ->> 'role' IN ('admin', 'super_admin'))));
    END IF;
END $$;

-- 7. Triggers for updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_bod_reports_updated_at ON public.bod_quarterly_reports;
CREATE TRIGGER update_bod_reports_updated_at BEFORE UPDATE ON public.bod_quarterly_reports FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS update_bod_tasks_updated_at ON public.bod_quarterly_tasks;
CREATE TRIGGER update_bod_tasks_updated_at BEFORE UPDATE ON public.bod_quarterly_tasks FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Create departments table
CREATE TABLE public.departments (
  id INTEGER NOT NULL DEFAULT nextval('departments_id_seq'::regclass) PRIMARY KEY,
  code VARCHAR NOT NULL UNIQUE,
  name VARCHAR NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create sequence for departments
CREATE SEQUENCE IF NOT EXISTS departments_id_seq;

-- Create interviewers table  
CREATE TABLE public.interviewers (
  id INTEGER NOT NULL DEFAULT nextval('interviewers_id_seq'::regclass) PRIMARY KEY,
  code VARCHAR NOT NULL UNIQUE,
  name VARCHAR NOT NULL,
  title VARCHAR,
  department_id INTEGER REFERENCES public.departments(id),
  email VARCHAR,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create sequence for interviewers
CREATE SEQUENCE IF NOT EXISTS interviewers_id_seq;

-- Enable RLS for departments
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

-- Create policies for departments
CREATE POLICY "departments_select_consolidated" 
ON public.departments 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "departments_modify_consolidated" 
ON public.departments 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Policy for unauthenticated read access to active departments
CREATE POLICY "frontend_departments_read" 
ON public.departments 
FOR SELECT 
USING (is_active = true);

-- Enable RLS for interviewers
ALTER TABLE public.interviewers ENABLE ROW LEVEL SECURITY;

-- Create policies for interviewers
CREATE POLICY "interviewers_select_consolidated" 
ON public.interviewers 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "interviewers_modify_consolidated" 
ON public.interviewers 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Policy for unauthenticated read access to active interviewers
CREATE POLICY "frontend_interviewers_read" 
ON public.interviewers 
FOR SELECT 
USING (is_active = true);

-- Insert default departments
INSERT INTO public.departments (code, name, description, sort_order) VALUES
('IT', 'IT Department', 'Phòng Công nghệ thông tin', 1),
('HR', 'HR Department', 'Phòng Nhân sự', 2),
('SALES', 'Sales Department', 'Phòng Kinh doanh', 3),
('MARKETING', 'Marketing Department', 'Phòng Marketing', 4),
('FINANCE', 'Finance Department', 'Phòng Tài chính', 5),
('OPERATIONS', 'Operations Department', 'Phòng Vận hành', 6);

-- Insert default interviewers
INSERT INTO public.interviewers (code, name, title, department_id, email, sort_order) VALUES
('CEO', 'Ban Giám đốc', 'Giám đốc điều hành', 1, 'ceo@company.com', 1),
('IT_MANAGER', 'Trưởng phòng IT', 'Trưởng phòng IT', 1, 'it.manager@company.com', 2),
('HR_MANAGER', 'Trưởng phòng Nhân sự', 'Trưởng phòng HR', 2, 'hr.manager@company.com', 3),
('TECH_LEAD', 'Tech Lead', 'Trưởng nhóm phát triển', 1, 'tech.lead@company.com', 4),
('PROJECT_MANAGER', 'Project Manager', 'Quản lý dự án', 1, 'pm@company.com', 5);
-- Migration: create_positions_table
-- Purpose: Create positions table for job position management with complete HR information
-- Tables created: positions

-- Create positions table
create table public.positions (
  id uuid not null default gen_random_uuid (),
  position_code character varying(50) not null,
  position_name text not null,
  description text null,
  requirements text null,
  benefits text null,
  department_id integer null,
  hr_contact_id uuid null,
  hr_manager_name text null default 'Tran Thuy Ngoc'::text,
  hr_manager_title text null default 'Truong bo phan Hanh chinh - Nhan su'::text,
  hr_manager_email text null default 'nhansu@kienthanhtin.com'::text,
  hr_manager_phone text null default '0919 534 349'::text,
  interviewer_id uuid null,
  default_interview_location text null default 'Van phong cong ty'::text,
  interview_duration_minutes integer null default 60,
  interview_type text null default 'in_person'::text,
  company_name text null default 'CONG TY TNHH KIEN THANH TIN'::text,
  company_full_name text null default 'CONG TY TRACH NHIEM HUU HAN KIEN THANH TIN'::text,
  company_address text null default '30 duong so 5, Phuong 11, Quan 6, TPHCM'::text,
  company_branch_address text null default '66 An Duong Vuong, Phuong An Lac A, Quan Binh Tan, TP Ho Chi Minh'::text,
  company_tax_code text null default '0311814107'::text,
  company_phone text null default '(028) 3751 9135'::text,
  company_email text null default 'nhansu@kienthanhtin.com'::text,
  company_website text null default 'kienthanhtin.com'::text,
  company_logo_url text null default '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png'::text,
  salary_range_min numeric null,
  salary_range_max numeric null,
  salary_currency text null default 'VND'::text,
  job_type text null default 'full_time'::text,
  work_location text null default 'Van phong cong ty'::text,
  is_remote_allowed boolean null default false,
  status text null default 'active'::text,
  priority integer null default 1,
  published_at timestamp with time zone null,
  closing_date timestamp with time zone null,
  created_by uuid null,
  updated_by uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint positions_pkey primary key (id),
  constraint positions_position_code_key unique (position_code),
  constraint positions_interview_type_check check (
    (
      interview_type = any (
        array[
          'in_person'::text,
          'online'::text,
          'phone'::text,
          'hybrid'::text
        ]
      )
    )
  ),
  constraint positions_status_check check (
    (
      status = any (
        array[
          'active'::text,
          'paused'::text,
          'closed'::text,
          'draft'::text,
          'deleted'::text
        ]
      )
    )
  ),
  constraint positions_job_type_check check (
    (
      job_type = any (
        array[
          'full_time'::text,
          'part_time'::text,
          'contract'::text,
          'internship'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

-- Create indexes
create index IF not exists idx_positions_department_id on public.positions using btree (department_id) TABLESPACE pg_default;
create index IF not exists idx_positions_hr_contact_id on public.positions using btree (hr_contact_id) TABLESPACE pg_default;
create index IF not exists idx_positions_interviewer on public.positions using btree (interviewer_id) TABLESPACE pg_default;
create index IF not exists idx_positions_created_by on public.positions using btree (created_by) TABLESPACE pg_default;
create index IF not exists idx_positions_updated_by on public.positions using btree (updated_by) TABLESPACE pg_default;
create index IF not exists idx_positions_status on public.positions using btree (status) TABLESPACE pg_default;
create index IF not exists idx_positions_position_code on public.positions using btree (position_code) TABLESPACE pg_default;

-- Enable RLS
ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow authenticated users to read active positions
CREATE POLICY "Allow authenticated users to read active positions" ON public.positions
  FOR SELECT USING (auth.role() = 'authenticated' AND status = 'active');

-- Allow authenticated users to read all positions (for admin/hr)
CREATE POLICY "Allow authenticated users to read all positions" ON public.positions
  FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert positions
CREATE POLICY "Allow authenticated users to insert positions" ON public.positions
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update positions
CREATE POLICY "Allow authenticated users to update positions" ON public.positions
  FOR UPDATE USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to delete positions
CREATE POLICY "Allow authenticated users to delete positions" ON public.positions
  FOR DELETE USING (auth.role() = 'authenticated');

-- Insert sample positions
INSERT INTO public.positions (position_code, position_name, description, requirements, status, priority, published_at) VALUES
('DEV-001', 'Backend Developer', 'Phát triển hệ thống backend với Node.js, Python', 'Kinh nghiệm 2+ năm về backend development, thành thạo SQL', 'active', 1, now()),
('DEV-002', 'Frontend Developer', 'Phát triển giao diện người dùng với React, Vue.js', 'Kinh nghiệm 2+ năm về frontend development, thành thạo HTML/CSS/JS', 'active', 1, now()),
('DEV-003', 'Full Stack Developer', 'Phát triển toàn diện cả frontend và backend', 'Kinh nghiệm 3+ năm về full stack development', 'active', 1, now()),
('QA-001', 'QA Tester', 'Kiểm thử phần mềm và đảm bảo chất lượng sản phẩm', 'Kinh nghiệm 1+ năm về testing, hiểu biết về automation testing', 'active', 2, now()),
('BA-001', 'Business Analyst', 'Phân tích nghiệp vụ và yêu cầu hệ thống', 'Kinh nghiệm 2+ năm về business analysis, thành thạo SQL', 'active', 2, now()),
('PM-001', 'Project Manager', 'Quản lý dự án phát triển phần mềm', 'Kinh nghiệm 3+ năm về quản lý dự án, có chứng chỉ PMP ưu tiên', 'active', 1, now()),
('UX-001', 'UI/UX Designer', 'Thiết kế giao diện và trải nghiệm người dùng', 'Kinh nghiệm 2+ năm về UI/UX design, thành thạo Figma, Adobe XD', 'active', 2, now()),
('DATA-001', 'Data Analyst', 'Phân tích dữ liệu và tạo báo cáo business intelligence', 'Kinh nghiệm 1+ năm về data analysis, thành thạo SQL, Python, Excel', 'active', 2, now());

-- Rollback commands (commented out):
-- DROP TABLE IF EXISTS public.positions CASCADE;

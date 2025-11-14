-- Migration: create_positions_table
-- Purpose: Create positions table for job position management
-- Tables affected: positions

-- Step 1: Create positions table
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
  constraint positions_hr_contact_id_fkey foreign KEY (hr_contact_id) references company_contacts (id),
  constraint positions_interviewer_id_fkey foreign KEY (interviewer_id) references company_contacts (id),
  constraint positions_created_by_fkey foreign KEY (created_by) references auth.users (id),
  constraint positions_department_id_fkey foreign KEY (department_id) references departments (id),
  constraint positions_updated_by_fkey foreign KEY (updated_by) references auth.users (id),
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

-- Step 2: Create indexes
create index IF not exists idx_positions_department_id on public.positions using btree (department_id) TABLESPACE pg_default;
create index IF not exists idx_positions_hr_contact_id on public.positions using btree (hr_contact_id) TABLESPACE pg_default;
create index IF not exists idx_positions_interviewer on public.positions using btree (interviewer_id) TABLESPACE pg_default;
create index IF not exists idx_positions_created_by on public.positions using btree (created_by) TABLESPACE pg_default;
create index IF not exists idx_positions_updated_by on public.positions using btree (updated_by) TABLESPACE pg_default;

-- Step 3: Enable RLS
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;

-- Step 4: Create RLS policies
-- Allow authenticated users to view all positions
CREATE POLICY "positions_select_all" ON positions
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow authenticated users to insert positions
CREATE POLICY "positions_insert_authenticated" ON positions
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow authenticated users to update positions  
CREATE POLICY "positions_update_authenticated" ON positions
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow authenticated users to delete positions
CREATE POLICY "positions_delete_authenticated" ON positions
  FOR DELETE
  TO authenticated
  USING (true);

-- Rollback instructions:
-- DROP TABLE IF EXISTS public.positions CASCADE;

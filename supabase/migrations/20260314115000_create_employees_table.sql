-- ==========================================
-- Migration: Create Employees Table
-- Purpose: Centralize employee information
-- ==========================================

-- Function to handle updated_at
CREATE OR REPLACE FUNCTION public.update_employees_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Table Creation
CREATE TABLE public.employees (
  id uuid not null default gen_random_uuid (),
  employee_code text not null,
  full_name text not null,
  email text null,
  phone text null,
  position text null,
  department text null,
  team text null,
  office_location text null,
  hire_date date null,
  employment_status text null default 'ACTIVE'::text,
  source text null default 'MANUAL'::text,
  candidate_id uuid null,
  user_id uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  created_by uuid null,
  constraint employees_pkey primary key (id),
  constraint employees_employee_code_key unique (employee_code),
  constraint fk_employees_candidate_id foreign KEY (candidate_id) references candidates (id) on delete set null,
  constraint fk_employees_user_id foreign KEY (user_id) references profiles (id) on delete set null,
  constraint valid_employment_status check (
    (
      employment_status = any (
        array[
          'ACTIVE'::text,
          'INACTIVE'::text,
          'ON_LEAVE'::text,
          'TERMINATED'::text
        ]
      )
    )
  ),
  constraint valid_source check (
    (
      source = any (
        array[
          'IMPORT'::text,
          'MANUAL'::text,
          'FROM_CANDIDATE'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_employees_employee_code on public.employees using btree (employee_code) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_employees_email on public.employees using btree (email) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_employees_department on public.employees using btree (department) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_employees_employment_status on public.employees using btree (employment_status) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_employees_candidate_id on public.employees using btree (candidate_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_employees_user_id on public.employees using btree (user_id) TABLESPACE pg_default;

-- Trigger
CREATE TRIGGER trigger_employees_updated_at 
BEFORE UPDATE ON public.employees 
FOR EACH ROW
EXECUTE FUNCTION public.update_employees_updated_at();

-- ==========================================
-- Migration: Add Dynamic Handover Rep Columns
-- Purpose: Allow selecting handover representatives from employees/profiles
-- ==========================================

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS it_dept TEXT,
  ADD COLUMN IF NOT EXISTS sender_user_id UUID REFERENCES public.employees(id),
  ADD COLUMN IF NOT EXISTS it_user_id UUID REFERENCES public.employees(id);

COMMENT ON COLUMN public.user_resources.sender_user_id IS 'Link to the employee who is the Side A (sender/HR) representative';
COMMENT ON COLUMN public.user_resources.it_user_id IS 'Link to the employee who is the IT representative';

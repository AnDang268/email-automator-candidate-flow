-- Migration to add missing metadata columns to bod_quarterly_tasks
-- Created on 2026-07-08T12:30:00Z

ALTER TABLE public.bod_quarterly_tasks ADD COLUMN IF NOT EXISTS kpi_id TEXT;
ALTER TABLE public.bod_quarterly_tasks ADD COLUMN IF NOT EXISTS code TEXT;
ALTER TABLE public.bod_quarterly_tasks ADD COLUMN IF NOT EXISTS owner TEXT;
ALTER TABLE public.bod_quarterly_tasks ADD COLUMN IF NOT EXISTS quarter TEXT;

-- Refresh schema cache notification
NOTIFY pgrst, 'reload schema';

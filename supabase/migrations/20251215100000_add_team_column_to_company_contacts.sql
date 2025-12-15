-- Migration: Add team column to company_contacts table
-- Purpose: Allow storing team information for interviewers (Backend, Frontend, QA, etc.)
-- Date: 2025-12-15

-- Add team column
ALTER TABLE public.company_contacts
  ADD COLUMN IF NOT EXISTS team TEXT;

-- Add index for team column (for filtering)
CREATE INDEX IF NOT EXISTS idx_company_contacts_team ON public.company_contacts(team);

-- Comment
COMMENT ON COLUMN public.company_contacts.team IS 'Team affiliation (Backend, Frontend, QA, DevOps, etc.)';

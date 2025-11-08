-- Add position column to candidates table for CV import position selection
-- Purpose: Store the position selected during CV import process
-- This column will be the primary source for TalentPool position filtering

-- Add position column to candidates table
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS position TEXT;

-- Add comment to document the purpose
COMMENT ON COLUMN public.candidates.position IS 'Position selected during CV import - primary source for TalentPool filtering';

-- Create index for better query performance on position filtering
CREATE INDEX IF NOT EXISTS idx_candidates_position ON public.candidates(position);

-- Create index for combined filtering (position + created_at for sorting)
CREATE INDEX IF NOT EXISTS idx_candidates_position_created_at ON public.candidates(position, created_at DESC);
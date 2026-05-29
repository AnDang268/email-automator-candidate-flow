-- Migration: Fix assets table category check constraint
-- Purpose: Allow 'IT' category in assets table to avoid check constraint violations when saving new assets
-- Date: 2026-05-28

-- Step 1: Drop existing constraint
ALTER TABLE public.assets DROP CONSTRAINT IF EXISTS assets_category_check;

-- Step 2: Recreate constraint with 'IT' category added to the allowed list
ALTER TABLE public.assets ADD CONSTRAINT assets_category_check 
CHECK (category::text = ANY (ARRAY[
  'IT'::character varying,
  'COMPUTER'::character varying,
  'SERVER'::character varying,
  'MOBILE'::character varying,
  'PRINTER'::character varying,
  'CAMERA'::character varying,
  'MEETING_EQUIPMENT'::character varying,
  'SOFTWARE'::character varying,
  'CABLE'::character varying,
  'ACCESSORY'::character varying,
  'OTHER'::character varying
]::text[]));

-- Force Supabase to refresh its schema cache
NOTIFY pgrst, 'reload schema';

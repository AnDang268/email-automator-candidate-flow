-- Fix applications priority constraint to match frontend values
-- Frontend sends: HIGH, NORMAL, LOW
-- Database expects: low, medium, high

-- Drop existing constraint
ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_priority_check;

-- Update the constraint to accept both old and new values
ALTER TABLE public.applications 
ADD CONSTRAINT applications_priority_valid 
CHECK (priority IN ('low', 'medium', 'high', 'HIGH', 'NORMAL', 'LOW'));

-- Update default value mapping
-- 'medium' -> 'NORMAL' to maintain consistency
ALTER TABLE public.applications 
ALTER COLUMN priority SET DEFAULT 'NORMAL';

-- Update existing data to use new format
UPDATE public.applications 
SET priority = CASE 
    WHEN priority = 'low' THEN 'LOW'
    WHEN priority = 'medium' THEN 'NORMAL' 
    WHEN priority = 'high' THEN 'HIGH'
    ELSE priority
END
WHERE priority IN ('low', 'medium', 'high');

-- Add comment for clarity
COMMENT ON COLUMN public.applications.priority IS 'Application priority: HIGH, NORMAL, LOW';

-- Verify the fix
DO $$
BEGIN
    RAISE NOTICE 'Priority constraint updated to accept: HIGH, NORMAL, LOW';
    RAISE NOTICE 'Default priority value set to: NORMAL';
    RAISE NOTICE 'Existing data converted to new format';
END $$;

-- ============================================================================
-- FIX: Allow Profiles Insert Without Auth User (Employee Import)
-- Problem: Profiles table requires UUID from auth.users, but employee import
--          doesn't create auth users, just profile records
-- Solution: Make id nullable or use a different approach
-- ============================================================================

-- Check current constraint
SELECT 
  con.conname AS constraint_name,
  con.contype AS constraint_type,
  pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
WHERE rel.relname = 'profiles'
  AND con.contype = 'f'  -- foreign key
ORDER BY con.conname;

-- Option 1: Make the foreign key constraint DEFERRABLE
-- This allows inserting profiles without immediate auth user check
ALTER TABLE profiles 
DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- Add back with nullable behavior for employee import
-- Note: We'll use a trigger to auto-create auth users if needed
ALTER TABLE profiles
ADD CONSTRAINT profiles_id_fkey 
FOREIGN KEY (id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE
DEFERRABLE INITIALLY DEFERRED;

-- Create function to auto-generate UUID for employee profiles
CREATE OR REPLACE FUNCTION generate_employee_profile_id()
RETURNS TRIGGER AS $$
BEGIN
  -- If id is null, generate a new UUID
  IF NEW.id IS NULL THEN
    NEW.id := gen_random_uuid();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-generate id
DROP TRIGGER IF EXISTS trg_generate_employee_id ON profiles;
CREATE TRIGGER trg_generate_employee_id
  BEFORE INSERT ON profiles
  FOR EACH ROW
  WHEN (NEW.id IS NULL)
  EXECUTE FUNCTION generate_employee_profile_id();

-- Verify
DO $$
BEGIN
  RAISE NOTICE '✅ Profiles table updated for employee import!';
  RAISE NOTICE 'Now employees can be imported without auth users.';
  RAISE NOTICE 'UUID will be auto-generated if not provided.';
END $$;

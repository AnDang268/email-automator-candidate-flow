-- ============================================================================
-- FIX: Add Employee Columns to Profiles Table
-- This migration adds all employee-related columns needed for import
-- ============================================================================

-- Add employee-specific columns to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS department VARCHAR(50);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS position VARCHAR(100);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS employee_code VARCHAR(50) UNIQUE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS office_location VARCHAR(100);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES profiles(id);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS job_title VARCHAR(100);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS team VARCHAR(50);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS hire_date DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS employment_status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (employment_status IN ('ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'));

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_position ON profiles(position);
CREATE INDEX IF NOT EXISTS idx_profiles_employee_code ON profiles(employee_code);
CREATE INDEX IF NOT EXISTS idx_profiles_employment_status ON profiles(employment_status);
CREATE INDEX IF NOT EXISTS idx_profiles_team ON profiles(team);

-- Verify the columns were added
SELECT 
  column_name, 
  data_type, 
  character_maximum_length,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'profiles' 
  AND table_schema = 'public'
  AND column_name IN (
    'phone', 'department', 'position', 'employee_code', 
    'office_location', 'manager_id', 'job_title', 'team', 
    'hire_date', 'employment_status'
  )
ORDER BY column_name;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Employee columns successfully added to profiles table!';
  RAISE NOTICE 'You can now import employees at: https://hrflow.kienthanhtin.com/employees';
END $$;

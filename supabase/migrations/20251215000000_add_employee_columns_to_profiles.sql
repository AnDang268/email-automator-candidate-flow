-- Migration: Add employee management columns to profiles table
-- Purpose: Enable employee management functionality by adding missing columns
-- Date: 2025-12-15
-- Tables affected: profiles

-- ============================================================================
-- ADD EMPLOYEE MANAGEMENT COLUMNS TO PROFILES
-- ============================================================================

-- Add employee fields to profiles table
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

-- Add comments to explain column purpose
COMMENT ON COLUMN profiles.phone IS 'Employee contact phone number';
COMMENT ON COLUMN profiles.department IS 'Employee department (IT, HR, SALES, etc.)';
COMMENT ON COLUMN profiles.position IS 'Job position/title';
COMMENT ON COLUMN profiles.employee_code IS 'Unique employee identifier (e.g., IT001, HR002)';
COMMENT ON COLUMN profiles.office_location IS 'Office or work location';
COMMENT ON COLUMN profiles.manager_id IS 'Direct manager (references profiles.id)';
COMMENT ON COLUMN profiles.job_title IS 'Official job title';
COMMENT ON COLUMN profiles.team IS 'Team or group within department';
COMMENT ON COLUMN profiles.hire_date IS 'Date of employment start';
COMMENT ON COLUMN profiles.employment_status IS 'Current employment status';

-- Create indexes for frequently queried fields
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_position ON profiles(position);
CREATE INDEX IF NOT EXISTS idx_profiles_employee_code ON profiles(employee_code);
CREATE INDEX IF NOT EXISTS idx_profiles_employment_status ON profiles(employment_status);
CREATE INDEX IF NOT EXISTS idx_profiles_manager_id ON profiles(manager_id);

-- ============================================================================
-- UPDATE RLS POLICIES (if needed)
-- ============================================================================
-- Note: Existing RLS policies should automatically cover these new columns
-- as they are part of the profiles table

-- ============================================================================
-- VERIFICATION
-- ============================================================================
DO $$
BEGIN
    RAISE NOTICE '============================================';
    RAISE NOTICE '✅ Employee columns added to profiles table';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'Added columns:';
    RAISE NOTICE '  - phone (VARCHAR 20)';
    RAISE NOTICE '  - department (VARCHAR 50)';
    RAISE NOTICE '  - position (VARCHAR 100)';
    RAISE NOTICE '  - employee_code (VARCHAR 50, UNIQUE)';
    RAISE NOTICE '  - office_location (VARCHAR 100)';
    RAISE NOTICE '  - manager_id (UUID, FK to profiles)';
    RAISE NOTICE '  - job_title (VARCHAR 100)';
    RAISE NOTICE '  - team (VARCHAR 50)';
    RAISE NOTICE '  - hire_date (DATE)';
    RAISE NOTICE '  - employment_status (VARCHAR 20, DEFAULT ACTIVE)';
    RAISE NOTICE '============================================';
    RAISE NOTICE '📊 Indexes created on:';
    RAISE NOTICE '  - department, position, employee_code';
    RAISE NOTICE '  - employment_status, manager_id';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '  1. Test employee import at /employees route';
    RAISE NOTICE '  2. Verify employee data displays correctly';
    RAISE NOTICE '  3. Test employee CRUD operations';
    RAISE NOTICE '============================================';
END $$;

-- ============================================================================
-- ROLLBACK INSTRUCTIONS (if needed)
-- ============================================================================
-- To rollback this migration, run:
-- 
-- ALTER TABLE profiles DROP COLUMN IF EXISTS phone;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS department;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS position;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS employee_code;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS office_location;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS manager_id;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS job_title;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS team;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS hire_date;
-- ALTER TABLE profiles DROP COLUMN IF EXISTS employment_status;
-- 
-- DROP INDEX IF EXISTS idx_profiles_department;
-- DROP INDEX IF EXISTS idx_profiles_position;
-- DROP INDEX IF EXISTS idx_profiles_employee_code;
-- DROP INDEX IF EXISTS idx_profiles_employment_status;
-- DROP INDEX IF EXISTS idx_profiles_manager_id;

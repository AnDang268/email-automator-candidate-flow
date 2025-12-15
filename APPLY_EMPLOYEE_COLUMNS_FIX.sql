-- ============================================
-- APPLY THIS MIGRATION IMMEDIATELY
-- Fix for 400 Bad Request on employee import
-- ============================================

-- Run this SQL directly in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql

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

-- Add comments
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

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_position ON profiles(position);
CREATE INDEX IF NOT EXISTS idx_profiles_employee_code ON profiles(employee_code);
CREATE INDEX IF NOT EXISTS idx_profiles_employment_status ON profiles(employment_status);
CREATE INDEX IF NOT EXISTS idx_profiles_manager_id ON profiles(manager_id);

-- Verify
SELECT 
    column_name, 
    data_type, 
    character_maximum_length,
    column_default,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'profiles' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

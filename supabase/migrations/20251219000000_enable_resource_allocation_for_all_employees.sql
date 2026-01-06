-- ============================================================================
-- Migration: Enable resource allocation for all employees
-- Purpose: Add employee_id to user_resources to allow assigning resources to 
--          employees who do not have system accounts (profiles)
-- ============================================================================

-- Step 1: Add employee_id column to user_resources
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'user_resources' AND column_name = 'employee_id'
    ) THEN
        ALTER TABLE user_resources ADD COLUMN employee_id UUID;
        RAISE NOTICE 'Added employee_id column to user_resources';
    END IF;
END $$;

-- Step 2: Add foreign key constraint to employees table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'user_resources'
        AND constraint_name = 'user_resources_employee_id_fkey'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_employee_id_fkey
            FOREIGN KEY (employee_id)
            REFERENCES employees(id)
            ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key: employee_id -> employees(id)';
    END IF;
END $$;

-- Step 3: Make user_id nullable (if it's not already)
-- This allows assigning resources to employees without system accounts
ALTER TABLE user_resources ALTER COLUMN user_id DROP NOT NULL;

-- Step 4: Backfill employee_id from user_id 
-- (Connect existing resources to employees via their user/profile link)
DO $$
BEGIN
    UPDATE user_resources ur
    SET employee_id = p.employee_id
    FROM profiles p
    WHERE ur.user_id = p.id
    AND ur.employee_id IS NULL
    AND p.employee_id IS NOT NULL;
    
    RAISE NOTICE 'Backfilled employee_id from profiles';
END $$;

-- Step 5: Create index for employee_id
CREATE INDEX IF NOT EXISTS idx_user_resources_employee_id ON user_resources(employee_id);

-- Step 6: Update RLS policies to allow access based on employee_id (optional/future proofing)
-- For now, we keep the existing policies which are based on authenticated users (HR/Admin) managing these resources.
-- The existing policies allow authenticated users to view/edit all resources, which is fine for an internal tool.

-- Notice
DO $$
BEGIN
    RAISE NOTICE '✅ Migration complete: user_resources now supports direct employee assignment';
END $$;

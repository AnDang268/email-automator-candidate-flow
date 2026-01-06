-- Add employee_id to assets table to allow assigning to any employee
-- (not just those with system accounts)

-- Step 1: Add employee_id column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'assets' AND column_name = 'employee_id'
    ) THEN
        ALTER TABLE assets ADD COLUMN employee_id UUID;
        RAISE NOTICE 'Added employee_id column to assets';
    END IF;
END $$;

-- Step 2: Add foreign key constraint
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'assets'
        AND constraint_name = 'assets_employee_id_fkey'
    ) THEN
        ALTER TABLE assets
            ADD CONSTRAINT assets_employee_id_fkey
            FOREIGN KEY (employee_id)
            REFERENCES employees(id)
            ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key: employee_id -> employees(id)';
    END IF;
END $$;

-- Step 3: Backfill employee_id from assigned_to_user_id (if exists)
DO $$
BEGIN
    -- Check if assigned_to_user_id exists
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'assets' AND column_name = 'assigned_to_user_id'
    ) THEN
        UPDATE assets a
        SET employee_id = p.employee_id
        FROM profiles p
        WHERE a.assigned_to_user_id = p.id
        AND a.employee_id IS NULL
        AND p.employee_id IS NOT NULL;
        
        RAISE NOTICE 'Backfilled employee_id from assigned_to_user_id';
    END IF;
END $$;

-- Step 4: Add index for performance
CREATE INDEX IF NOT EXISTS idx_assets_employee_id ON assets(employee_id);

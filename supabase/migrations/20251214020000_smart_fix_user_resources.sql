-- ============================================================================
-- Smart migration: Handle multiple possible user_resources schemas
-- ============================================================================

-- Step 1: Check and rename employee_user_id to user_id (if exists)
DO $$
BEGIN
    -- Only rename if employee_user_id exists and user_id doesn't
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'user_resources' AND column_name = 'employee_user_id'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'user_resources' AND column_name = 'user_id'
    ) THEN
        ALTER TABLE user_resources RENAME COLUMN employee_user_id TO user_id;
        RAISE NOTICE 'Renamed employee_user_id to user_id';
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'user_resources' AND column_name = 'user_id'
    ) THEN
        RAISE NOTICE 'Column user_id already exists, skipping rename';
    ELSE
        RAISE EXCEPTION 'Neither employee_user_id nor user_id exists in user_resources table';
    END IF;
END $$;

-- Step 2: Ensure user_id has proper foreign key constraint
DO $$
BEGIN
    -- Drop existing FK if exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'user_resources'
        AND constraint_name LIKE '%user_id%'
        AND constraint_type = 'FOREIGN KEY'
    ) THEN
        EXECUTE (
            SELECT 'ALTER TABLE user_resources DROP CONSTRAINT ' || constraint_name
            FROM information_schema.table_constraints
            WHERE table_name = 'user_resources'
            AND constraint_name LIKE '%user_id%'
            AND constraint_type = 'FOREIGN KEY'
            LIMIT 1
        );
    END IF;

    -- Add new FK constraint
    ALTER TABLE user_resources
        ADD CONSTRAINT user_resources_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

    RAISE NOTICE 'Added foreign key constraint for user_id';
END $$;

-- Step 3: Drop denormalized columns (if they exist)
DO $$
DECLARE
    col TEXT;
BEGIN
    FOREACH col IN ARRAY ARRAY['employee_name', 'department', 'position', 'manager_name']
    LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'user_resources' AND column_name = col
        ) THEN
            EXECUTE 'ALTER TABLE user_resources DROP COLUMN ' || col;
            RAISE NOTICE 'Dropped column: %', col;
        END IF;
    END LOOP;
END $$;

-- Step 4: Drop old unused columns (if they exist)
DO $$
DECLARE
    col TEXT;
BEGIN
    FOREACH col IN ARRAY ARRAY[
        'email_assigned', 'permissions', 'password', 'license_type',
        'support_contact', 'documentation_url', 'monthly_cost', 'annual_cost',
        'handover_approved_by', 'handover_approval_date', 'days_until_expiry',
        'alert_status', 'last_alert_sent_at', 'tags', 'device_serial',
        'software_version', 'installation_date', 'it_support_contact',
        'backup_contact', 'cost_center', 'currency'
    ]
    LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'user_resources' AND column_name = col
        ) THEN
            EXECUTE 'ALTER TABLE user_resources DROP COLUMN ' || col;
            RAISE NOTICE 'Dropped old column: %', col;
        END IF;
    END LOOP;
END $$;

-- Step 5: Add new columns (if they don't exist)
ALTER TABLE user_resources
    ADD COLUMN IF NOT EXISTS access_url TEXT;

ALTER TABLE user_resources
    ADD COLUMN IF NOT EXISTS password_encrypted TEXT;

-- Step 6: Ensure handover_to_user_id has FK constraint
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'user_resources'
        AND constraint_name LIKE '%handover_to_user_id%'
        AND constraint_type = 'FOREIGN KEY'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_handover_to_user_id_fkey
            FOREIGN KEY (handover_to_user_id) REFERENCES profiles(id) ON DELETE SET NULL;
        RAISE NOTICE 'Added FK constraint for handover_to_user_id';
    END IF;
END $$;

-- Step 7: Update resource_type enum constraint
DO $$
BEGIN
    -- Drop old constraint if exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'user_resources'
        AND constraint_name = 'user_resources_resource_type_check'
    ) THEN
        ALTER TABLE user_resources DROP CONSTRAINT user_resources_resource_type_check;
    END IF;

    -- Add new constraint with updated types
    ALTER TABLE user_resources
        ADD CONSTRAINT user_resources_resource_type_check
        CHECK (resource_type IN (
            'EMAIL_ACCOUNT',
            'SYSTEM_ACCESS',
            'SOFTWARE_LICENSE',
            'VPN_ACCESS',
            'CLOUD_SERVICE',
            'DATABASE_ACCESS',
            'APPLICATION_ACCESS',
            'OTHER'
        ));

    RAISE NOTICE 'Updated resource_type constraint';
END $$;

-- Step 8: Simplify access_level constraint
DO $$
BEGIN
    -- Drop old constraint if exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'user_resources'
        AND constraint_name = 'user_resources_access_level_check'
    ) THEN
        ALTER TABLE user_resources DROP CONSTRAINT user_resources_access_level_check;
    END IF;

    -- Add new constraint
    ALTER TABLE user_resources
        ADD CONSTRAINT user_resources_access_level_check
        CHECK (access_level IN ('read', 'write', 'admin', 'full', 'limited'));

    RAISE NOTICE 'Updated access_level constraint';
END $$;

-- Step 9: Update indexes
DROP INDEX IF EXISTS idx_user_resources_employee;
CREATE INDEX IF NOT EXISTS idx_user_resources_user ON user_resources(user_id);

-- Step 10: Ensure RLS is enabled and policies exist
ALTER TABLE user_resources ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist
DROP POLICY IF EXISTS "user_resources_authenticated_read" ON user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_write" ON user_resources;

-- Create new policies
CREATE POLICY "user_resources_authenticated_read" ON user_resources
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "user_resources_authenticated_write" ON user_resources
    FOR ALL USING (auth.role() = 'authenticated');

-- Step 11: Grant permissions
GRANT ALL ON user_resources TO authenticated;

-- Step 12: Add helpful comments
COMMENT ON TABLE user_resources IS 'User resources with user_id linking to profiles via JOIN (not denormalized)';
COMMENT ON COLUMN user_resources.user_id IS 'Links to profiles.id - employee data comes from JOIN';
COMMENT ON COLUMN user_resources.access_url IS 'URL for accessing the resource/service';
COMMENT ON COLUMN user_resources.password_encrypted IS 'Encrypted password storage';

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ user_resources schema migration completed successfully!';
END $$;

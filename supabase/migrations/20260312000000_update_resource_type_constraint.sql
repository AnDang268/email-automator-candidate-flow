-- Update resource_type check constraint to include HARDWARE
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
            'HARDWARE',
            'EMAIL_ACCOUNT',
            'SYSTEM_ACCESS',
            'SOFTWARE_LICENSE',
            'VPN_ACCESS',
            'CLOUD_SERVICE',
            'DATABASE_ACCESS',
            'APPLICATION_ACCESS',
            'OTHER'
        ));

    RAISE NOTICE 'Updated resource_type constraint to include HARDWARE';
END $$;

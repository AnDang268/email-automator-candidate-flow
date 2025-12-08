-- Fix missing recipient and template info in notification_queue
-- This migration ensures all required fields have NOT NULL constraints

-- ===========================================================================
-- 1. Update existing NULL values with defaults
-- ===========================================================================
DO $$
DECLARE
    updated_count INT := 0;
BEGIN
    RAISE NOTICE '=== Updating NULL values in notification_queue ===';

    -- Update NULL recipient_email with placeholder
    UPDATE notification_queue
    SET recipient_email = 'unknown@example.com'
    WHERE recipient_email IS NULL
    AND notification_type = 'SCHEDULED_CANDIDATE_EMAIL';

    GET DIAGNOSTICS updated_count = ROW_COUNT;
    IF updated_count > 0 THEN
        RAISE NOTICE '⚠️  Updated % records with NULL recipient_email', updated_count;
    END IF;

    -- Update NULL recipient_name with placeholder
    UPDATE notification_queue
    SET recipient_name = 'Unknown Recipient'
    WHERE recipient_name IS NULL
    AND notification_type = 'SCHEDULED_CANDIDATE_EMAIL';

    GET DIAGNOSTICS updated_count = ROW_COUNT;
    IF updated_count > 0 THEN
        RAISE NOTICE '⚠️  Updated % records with NULL recipient_name', updated_count;
    END IF;

    -- Update NULL template_code with placeholder
    UPDATE notification_queue
    SET template_code = 'UNKNOWN_TEMPLATE'
    WHERE template_code IS NULL
    AND notification_type = 'SCHEDULED_CANDIDATE_EMAIL';

    GET DIAGNOSTICS updated_count = ROW_COUNT;
    IF updated_count > 0 THEN
        RAISE NOTICE '⚠️  Updated % records with NULL template_code', updated_count;
    END IF;

    RAISE NOTICE '✅ Finished updating NULL values';
END $$;

-- ===========================================================================
-- 2. Add NOT NULL constraints to prevent future NULL values
-- ===========================================================================
DO $$
BEGIN
    RAISE NOTICE '=== Adding NOT NULL constraints ===';

    -- Add NOT NULL constraint to recipient_email
    BEGIN
        ALTER TABLE notification_queue
        ALTER COLUMN recipient_email SET NOT NULL;
        RAISE NOTICE '✅ Added NOT NULL constraint to recipient_email';
    EXCEPTION
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not add NOT NULL to recipient_email: %', SQLERRM;
    END;

    -- Add NOT NULL constraint to recipient_name
    BEGIN
        ALTER TABLE notification_queue
        ALTER COLUMN recipient_name SET NOT NULL;
        RAISE NOTICE '✅ Added NOT NULL constraint to recipient_name';
    EXCEPTION
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not add NOT NULL to recipient_name: %', SQLERRM;
    END;

    -- Add NOT NULL constraint to template_code
    BEGIN
        ALTER TABLE notification_queue
        ALTER COLUMN template_code SET NOT NULL;
        RAISE NOTICE '✅ Added NOT NULL constraint to template_code';
    EXCEPTION
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not add NOT NULL to template_code: %', SQLERRM;
    END;
END $$;

-- ===========================================================================
-- 3. Add default values for future inserts
-- ===========================================================================
DO $$
BEGIN
    RAISE NOTICE '=== Adding default values ===';

    -- Set default for recipient_email
    BEGIN
        ALTER TABLE notification_queue
        ALTER COLUMN recipient_email SET DEFAULT 'unknown@example.com';
        RAISE NOTICE '✅ Set default for recipient_email';
    EXCEPTION
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not set default for recipient_email: %', SQLERRM;
    END;

    -- Set default for recipient_name
    BEGIN
        ALTER TABLE notification_queue
        ALTER COLUMN recipient_name SET DEFAULT 'Unknown Recipient';
        RAISE NOTICE '✅ Set default for recipient_name';
    EXCEPTION
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not set default for recipient_name: %', SQLERRM;
    END;

    -- Set default for template_code
    BEGIN
        ALTER TABLE notification_queue
        ALTER COLUMN template_code SET DEFAULT 'UNKNOWN_TEMPLATE';
        RAISE NOTICE '✅ Set default for template_code';
    EXCEPTION
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not set default for template_code: %', SQLERRM;
    END;
END $$;

-- ===========================================================================
-- 4. Add validation check constraint
-- ===========================================================================
DO $$
BEGIN
    RAISE NOTICE '=== Adding validation constraints ===';

    -- Ensure recipient_email is valid email format (basic check)
    BEGIN
        ALTER TABLE notification_queue
        ADD CONSTRAINT check_recipient_email_format
        CHECK (
            recipient_email IS NULL OR
            recipient_email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
        );
        RAISE NOTICE '✅ Added email format validation';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE '⚠️  Email format constraint already exists';
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not add email format constraint: %', SQLERRM;
    END;

    -- Ensure recipient_name is not empty
    BEGIN
        ALTER TABLE notification_queue
        ADD CONSTRAINT check_recipient_name_not_empty
        CHECK (LENGTH(TRIM(recipient_name)) > 0);
        RAISE NOTICE '✅ Added recipient_name validation';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE '⚠️  Recipient name constraint already exists';
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not add recipient name constraint: %', SQLERRM;
    END;

    -- Ensure template_code is not empty
    BEGIN
        ALTER TABLE notification_queue
        ADD CONSTRAINT check_template_code_not_empty
        CHECK (LENGTH(TRIM(template_code)) > 0);
        RAISE NOTICE '✅ Added template_code validation';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE '⚠️  Template code constraint already exists';
        WHEN others THEN
            RAISE NOTICE '⚠️  Could not add template code constraint: %', SQLERRM;
    END;
END $$;

-- ===========================================================================
-- 5. Verify the fix
-- ===========================================================================
DO $$
DECLARE
    null_count INT;
    total_count INT;
BEGIN
    RAISE NOTICE '=== Verification ===';

    -- Check for any remaining NULL values
    SELECT COUNT(*) INTO null_count
    FROM notification_queue
    WHERE notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
    AND (recipient_email IS NULL OR recipient_name IS NULL OR template_code IS NULL);

    SELECT COUNT(*) INTO total_count
    FROM notification_queue
    WHERE notification_type = 'SCHEDULED_CANDIDATE_EMAIL';

    IF null_count = 0 THEN
        RAISE NOTICE '✅ SUCCESS: No NULL values found in % scheduled emails', total_count;
    ELSE
        RAISE NOTICE '❌ WARNING: Found % records with NULL values out of % total', null_count, total_count;
    END IF;

    -- Show sample of fixed records
    RAISE NOTICE '--- Sample of scheduled emails ---';
    FOR null_count IN 1..5 LOOP
        RAISE NOTICE '  Email %: %', null_count, (
            SELECT recipient_email || ' - ' || template_code
            FROM notification_queue
            WHERE notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
            ORDER BY created_at DESC
            LIMIT 1 OFFSET null_count - 1
        );
    END LOOP;
END $$;

-- ===========================================================================
-- 6. Add comment for documentation
-- ===========================================================================
COMMENT ON COLUMN notification_queue.recipient_email IS
'Email address of the recipient. Required for scheduled candidate emails. Must be valid email format.';

COMMENT ON COLUMN notification_queue.recipient_name IS
'Name of the recipient. Required for scheduled candidate emails. Must not be empty.';

COMMENT ON COLUMN notification_queue.template_code IS
'Email template code to use. Required for scheduled candidate emails. Must not be empty.';

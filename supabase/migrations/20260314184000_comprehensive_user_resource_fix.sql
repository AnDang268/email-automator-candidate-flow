-- ==========================================
-- Migration: Comprehensive User Resource Fix
-- Purpose: Resolve 400 errors and ensure Side A/B consistency
-- ==========================================

DO $$ 
BEGIN
    -- 1. Ensure employee_id is UUID (if it was text/varchar)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_resources' AND column_name = 'employee_id'
        AND data_type != 'uuid'
    ) THEN
        ALTER TABLE user_resources ALTER COLUMN employee_id TYPE UUID USING employee_id::uuid;
    END IF;

    -- 2. Unified Resource Type Constraint
    -- We want to accept both HARDWARE and HARDWARE_DEVICE to avoid 400 errors from legacy code
    ALTER TABLE user_resources DROP CONSTRAINT IF EXISTS user_resources_resource_type_check;
    ALTER TABLE user_resources ADD CONSTRAINT user_resources_resource_type_check 
        CHECK (resource_type IN (
            'HARDWARE', 'HARDWARE_DEVICE', 'EMAIL_ACCOUNT', 'SYSTEM_ACCESS', 
            'SOFTWARE_LICENSE', 'VPN_ACCESS', 'CLOUD_SERVICE', 'DATABASE_ACCESS', 
            'APPLICATION_ACCESS', 'OTHER', 'SIM_CARD'
        ));

    -- 3. Ensure Side A Representative columns exist as UUID
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'sender_user_id') THEN
        ALTER TABLE user_resources ADD COLUMN sender_user_id UUID REFERENCES employees(id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'it_user_id') THEN
        ALTER TABLE user_resources ADD COLUMN it_user_id UUID REFERENCES employees(id);
    END IF;

    -- 4. Sync trigger for recipients (Optional but helpful for data integrity)
    -- If employee_id is set, and handover_to_user_id is null, we can't easily sync via DB 
    -- because handover_to_user_id usually points to profiles, while employee_id points to employees.
    -- Better to handle this in Frontend as requested by user.

    RAISE NOTICE '✅ user_resources schema fixed for both legacy and new types';
END $$;

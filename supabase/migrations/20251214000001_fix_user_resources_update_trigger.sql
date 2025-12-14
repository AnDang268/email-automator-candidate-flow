-- ============================================================================
-- FIX USER_RESOURCES UPDATE TRIGGER
-- Created: 2025-12-14
-- Purpose: Fix trigger to properly handle NULL expiry_date and prevent update errors
-- Issue: Trigger was not setting alert_status when expiry_date is NULL,
--        causing constraint violations during updates
-- ============================================================================

-- Drop existing trigger first
DROP TRIGGER IF EXISTS trigger_resource_expiry_calc ON user_resources;

-- Recreate function with improved logic
CREATE OR REPLACE FUNCTION calculate_resource_days_until_expiry()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.expiry_date IS NOT NULL THEN
        -- Calculate days until expiry
        NEW.days_until_expiry := EXTRACT(DAY FROM (NEW.expiry_date - CURRENT_DATE));

        -- Update alert status based on days until expiry
        IF NEW.days_until_expiry < 0 THEN
            NEW.alert_status := 'EXPIRED';
            -- Only auto-expire if status is currently ACTIVE
            IF NEW.status = 'ACTIVE' THEN
                NEW.status := 'EXPIRED';
            END IF;
        ELSIF NEW.days_until_expiry <= 7 THEN
            NEW.alert_status := 'CRITICAL';
        ELSIF NEW.days_until_expiry <= 30 THEN
            NEW.alert_status := 'WARNING';
        ELSE
            NEW.alert_status := 'NONE';
        END IF;
    ELSE
        -- ⚠️ CRITICAL FIX: If no expiry date, explicitly set alert fields
        -- This prevents NULL constraint violations
        NEW.days_until_expiry := NULL;
        NEW.alert_status := 'NONE';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
CREATE TRIGGER trigger_resource_expiry_calc
    BEFORE INSERT OR UPDATE ON user_resources
    FOR EACH ROW EXECUTE FUNCTION calculate_resource_days_until_expiry();

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Test the function exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.routines 
        WHERE routine_name = 'calculate_resource_days_until_expiry'
    ) THEN
        RAISE EXCEPTION 'Function calculate_resource_days_until_expiry not found!';
    END IF;
    
    RAISE NOTICE 'Trigger function successfully updated!';
END $$;

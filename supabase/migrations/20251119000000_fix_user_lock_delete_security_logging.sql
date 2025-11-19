-- Fix user lock/delete error: Foreign key constraint violation on hr_actions
-- Root cause: log_security_event tries to insert action types like 'SECURITY_USER_STATUS_CHANGE'
-- into hr_actions table, but these don't exist in hr_action_types table.
-- Solution: Use security_audit_logs table instead of hr_actions for security events

-- =============================================================================
-- Fix log_security_event to use security_audit_logs instead of hr_actions
-- =============================================================================

-- Drop the old function first (it has parameter name 'acting_user_id')
DROP FUNCTION IF EXISTS public.log_security_event(text, uuid, jsonb);

-- Create the new function with corrected logic
CREATE OR REPLACE FUNCTION public.log_security_event(
    event_type text,
    user_id uuid,
    details jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- Use security_audit_logs table instead of hr_actions
    -- This table is designed for security events and doesn't have foreign key constraints
    INSERT INTO public.security_audit_logs (
        event_type,
        table_name,
        user_id,
        event_details,
        ip_address,
        created_at
    ) VALUES (
        event_type,  -- Don't prefix with 'SECURITY_' since the table is already for security events
        'user_management',  -- Indicate this is related to user management
        user_id,
        details,
        inet_client_addr(),  -- Capture IP address for audit trail
        NOW()
    );
EXCEPTION
    WHEN OTHERS THEN
        -- If security_audit_logs fails, fall back to security_logs table
        BEGIN
            INSERT INTO public.security_logs (
                event_type,
                user_id,
                event_data,
                ip_address,
                created_at
            ) VALUES (
                event_type,
                user_id,
                details,
                inet_client_addr(),
                NOW()
            );
        EXCEPTION
            WHEN OTHERS THEN
                -- If both fail, don't block the operation, just log the error
                RAISE WARNING 'Failed to log security event: % - %', event_type, SQLERRM;
        END;
END;
$$;

-- Add comment to document the function
COMMENT ON FUNCTION public.log_security_event IS
'Logs security events to security_audit_logs or security_logs tables.
Used for tracking user management actions like status changes and role changes.
Falls back gracefully if logging fails to avoid blocking operations.';

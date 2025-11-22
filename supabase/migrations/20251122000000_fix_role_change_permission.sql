-- Fix role change permission to include super_admin
-- Issue: Users with super_admin role cannot change other users' roles

-- Drop existing function first (to allow return type change)
DROP FUNCTION IF EXISTS public.update_user_role_safe(uuid, text, text);

-- Recreate function with updated permission check
CREATE FUNCTION public.update_user_role_safe(user_id uuid, new_role text, new_role_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    current_user_role_code text;
BEGIN
    -- Get current user role_code (not role)
    SELECT role_code INTO current_user_role_code
    FROM public.profiles
    WHERE id = auth.uid();

    -- Allow super_admin, hr_admin, and admin to change roles
    IF current_user_role_code NOT IN ('super_admin', 'hr_admin', 'admin') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Access denied: Only administrators can change user roles');
    END IF;

    -- Cannot change your own role (unless you're super_admin)
    IF user_id = auth.uid() AND current_user_role_code != 'super_admin' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Cannot change your own role');
    END IF;

    -- Validate new role
    IF new_role NOT IN ('admin', 'hr_admin', 'hr_staff', 'hr_manager', 'user', 'viewer') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid role');
    END IF;

    -- Update user role
    UPDATE public.profiles
    SET role = new_role, role_code = new_role_code, updated_at = NOW()
    WHERE id = user_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'User not found');
    END IF;

    -- Log the action (if log function exists)
    BEGIN
        PERFORM log_security_event('ROLE_CHANGE', auth.uid(),
            jsonb_build_object(
                'target_user', user_id,
                'new_role', new_role,
                'new_role_code', new_role_code,
                'timestamp', NOW()
            ));
    EXCEPTION WHEN OTHERS THEN
        -- Ignore logging errors
        NULL;
    END;

    RETURN jsonb_build_object('success', true);
END;
$$;

COMMENT ON FUNCTION public.update_user_role_safe IS 'Safely update user role with admin permission check. Allows super_admin, hr_admin, and admin to change roles.';

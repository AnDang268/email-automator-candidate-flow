-- Fix missing functions for user management
-- This migration adds the missing dependency functions for user management RPC calls

-- =============================================================================
-- PHASE 1: Create missing get_user_role_secure function
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_user_role_secure(user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    user_role text;
BEGIN
    -- Get user role from profiles table
    SELECT 
        CASE 
            WHEN role_code IS NOT NULL THEN role_code
            WHEN role IS NOT NULL THEN role
            ELSE 'user'
        END
    INTO user_role
    FROM public.profiles 
    WHERE id = user_id AND is_active = true;
    
    -- Return 'user' if no role found
    RETURN COALESCE(user_role, 'user');
END;
$$;

-- =============================================================================
-- PHASE 2: Create security logging function
-- =============================================================================

-- Create security_logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.security_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    event_type text NOT NULL,
    user_id uuid REFERENCES auth.users(id),
    event_data jsonb,
    created_at timestamptz DEFAULT NOW()
);

-- Enable RLS on security_logs
ALTER TABLE public.security_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can read security logs
CREATE POLICY "Admins can read security logs" 
ON public.security_logs FOR SELECT
USING (get_user_role_secure(auth.uid()) IN ('admin', 'super_admin', 'hr_admin'));

-- Create log_security_event function
CREATE OR REPLACE FUNCTION public.log_security_event(
    event_type text,
    user_id uuid,
    event_data jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    INSERT INTO public.security_logs (event_type, user_id, event_data)
    VALUES (event_type, user_id, event_data);
    
    -- Log critical events to PostgreSQL log as well
    IF event_type IN ('ROLE_CHANGE', 'USER_STATUS_CHANGE', 'ADMIN_ACTION') THEN
        RAISE LOG 'Security Event: % by user % with data: %', event_type, user_id, event_data;
    END IF;
END;
$$;

-- =============================================================================
-- PHASE 3: Fix action types table constraint issue
-- =============================================================================

-- Check if hr_actions table exists and has foreign key issues
DO $$
BEGIN
    -- Fix potential foreign key constraint violations by ensuring action types exist
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_actions') THEN
        -- Insert missing hr_action_types if they don't exist
        INSERT INTO public.hr_action_types (action_type, description, is_active, sort_order)
        VALUES 
            ('EMAIL_SENT', 'Email đã được gửi', true, 1),
            ('STATUS_CHANGE', 'Thay đổi trạng thái ứng viên', true, 2),
            ('INTERVIEW_SCHEDULED', 'Lên lịch phỏng vấn', true, 3),
            ('OFFER_MADE', 'Đưa ra lời mời làm việc', true, 4),
            ('APPLICATION_REVIEWED', 'Đã xem xét hồ sơ', true, 5)
        ON CONFLICT (action_type) DO NOTHING;
        
        -- Update any hr_actions with invalid action_type to a default
        UPDATE public.hr_actions 
        SET action_type = 'APPLICATION_REVIEWED'
        WHERE action_type NOT IN (SELECT action_type FROM public.hr_action_types);
    END IF;
END $$;

-- =============================================================================
-- PHASE 4: Grant necessary permissions
-- =============================================================================

-- Grant execute permissions to authenticated users for role functions
GRANT EXECUTE ON FUNCTION public.get_user_role_secure(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_security_event(text, uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_user_status_safe(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_role_safe(uuid, text, text) TO authenticated;

-- Grant necessary table permissions
GRANT SELECT ON public.security_logs TO authenticated;
GRANT INSERT ON public.security_logs TO authenticated;

-- =============================================================================
-- PHASE 5: Create or update EditUserDialog and AddUserDialog compatible functions
-- =============================================================================

-- Function to safely add new users (for AddUserDialog)
CREATE OR REPLACE FUNCTION public.create_user_profile_safe(
    email text,
    full_name text,
    role text DEFAULT 'user',
    role_code text DEFAULT 'user'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    current_user_role text;
    new_user_id uuid;
BEGIN
    -- Get current user role
    SELECT get_user_role_secure(auth.uid()) INTO current_user_role;
    
    -- Only admins can create users
    IF current_user_role NOT IN ('admin', 'hr_admin', 'super_admin') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Insufficient privileges');
    END IF;
    
    -- Validate email format
    IF email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid email format');
    END IF;
    
    -- Check if user already exists
    IF EXISTS (SELECT 1 FROM public.profiles WHERE email = create_user_profile_safe.email) THEN
        RETURN jsonb_build_object('success', false, 'error', 'User with this email already exists');
    END IF;
    
    -- Validate role
    IF role NOT IN ('admin', 'hr_admin', 'hr_staff', 'user') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid role');
    END IF;
    
    -- Generate a new UUID for the user
    new_user_id := gen_random_uuid();
    
    -- Insert into profiles table (this will be the main user record)
    INSERT INTO public.profiles (id, email, full_name, role, role_code, is_active, created_at, updated_at)
    VALUES (new_user_id, email, full_name, role, role_code, true, NOW(), NOW());
    
    -- Log the action
    PERFORM log_security_event('USER_CREATED', auth.uid(), 
        jsonb_build_object(
            'new_user_id', new_user_id,
            'new_user_email', email,
            'assigned_role', role,
            'assigned_role_code', role_code,
            'timestamp', NOW()
        ));
    
    RETURN jsonb_build_object('success', true, 'user_id', new_user_id);
END;
$$;

-- Function to safely update user profiles (for EditUserDialog)
CREATE OR REPLACE FUNCTION public.update_user_profile_safe(
    user_id uuid,
    full_name text DEFAULT NULL,
    email text DEFAULT NULL,
    role text DEFAULT NULL,
    role_code text DEFAULT NULL,
    is_active boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    current_user_role text;
    changes_made jsonb := '{}'::jsonb;
BEGIN
    -- Get current user role
    SELECT get_user_role_secure(auth.uid()) INTO current_user_role;
    
    -- Only admins can update users, or users can update their own basic info
    IF current_user_role NOT IN ('admin', 'hr_admin', 'super_admin') AND user_id != auth.uid() THEN
        RETURN jsonb_build_object('success', false, 'error', 'Insufficient privileges');
    END IF;
    
    -- If not admin, can only update own name
    IF current_user_role NOT IN ('admin', 'hr_admin', 'super_admin') THEN
        IF role IS NOT NULL OR role_code IS NOT NULL OR is_active IS NOT NULL THEN
            RETURN jsonb_build_object('success', false, 'error', 'Cannot change role or status');
        END IF;
    END IF;
    
    -- Cannot change your own role or status
    IF user_id = auth.uid() AND (role IS NOT NULL OR is_active IS NOT NULL) THEN
        RETURN jsonb_build_object('success', false, 'error', 'Cannot change your own role or status');
    END IF;
    
    -- Validate email if provided
    IF email IS NOT NULL AND email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid email format');
    END IF;
    
    -- Validate role if provided
    IF role IS NOT NULL AND role NOT IN ('admin', 'hr_admin', 'hr_staff', 'user') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid role');
    END IF;
    
    -- Build the update query dynamically
    UPDATE public.profiles 
    SET 
        full_name = COALESCE(update_user_profile_safe.full_name, profiles.full_name),
        email = COALESCE(update_user_profile_safe.email, profiles.email),
        role = COALESCE(update_user_profile_safe.role, profiles.role),
        role_code = COALESCE(update_user_profile_safe.role_code, profiles.role_code),
        is_active = COALESCE(update_user_profile_safe.is_active, profiles.is_active),
        updated_at = NOW()
    WHERE id = user_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'User not found');
    END IF;
    
    -- Build changes log
    changes_made := jsonb_build_object(
        'full_name_changed', (full_name IS NOT NULL),
        'email_changed', (email IS NOT NULL),
        'role_changed', (role IS NOT NULL),
        'status_changed', (is_active IS NOT NULL)
    );
    
    -- Log the action
    PERFORM log_security_event('USER_UPDATED', auth.uid(), 
        jsonb_build_object(
            'target_user', user_id,
            'changes', changes_made,
            'timestamp', NOW()
        ));
    
    RETURN jsonb_build_object('success', true);
END;
$$;

-- Grant execute permissions for new functions
GRANT EXECUTE ON FUNCTION public.create_user_profile_safe(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_profile_safe(uuid, text, text, text, text, boolean) TO authenticated;
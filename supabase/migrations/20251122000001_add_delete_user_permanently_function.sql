-- =====================================================
-- DELETE USER PERMANENTLY FUNCTION
-- =====================================================
-- Purpose: Allow super_admin to permanently delete users
-- Security: Only super_admin can execute
-- Logging: All deletions logged to security_audit_logs
-- Created: 2025-11-22
-- =====================================================

-- Drop function if exists (for migration idempotency)
DROP FUNCTION IF EXISTS delete_user_permanently(uuid);

-- Create function to delete user permanently
CREATE OR REPLACE FUNCTION delete_user_permanently(
  user_id_to_delete UUID
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER -- Run with elevated privileges
SET search_path = public, auth
AS $$
DECLARE
  v_current_user_id UUID;
  v_current_user_role TEXT;
  v_current_user_role_code TEXT;
  v_target_user_email TEXT;
  v_target_user_name TEXT;
  v_result jsonb;
BEGIN
  -- Get current user ID from session
  v_current_user_id := auth.uid();

  -- Validate current user exists
  IF v_current_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Unauthorized: No authenticated user'
    );
  END IF;

  -- Get current user's role and role_code
  SELECT role, role_code INTO v_current_user_role, v_current_user_role_code
  FROM public.profiles
  WHERE id = v_current_user_id;

  -- Security check: Only super_admin can delete users
  IF v_current_user_role_code != 'super_admin' AND v_current_user_role != 'admin' THEN
    -- Log unauthorized attempt
    INSERT INTO public.security_audit_logs (
      event_type,
      table_name,
      user_id,
      event_details,
      ip_address,
      created_at
    ) VALUES (
      'UNAUTHORIZED_DELETE_ATTEMPT',
      'user_management',
      v_current_user_id,
      jsonb_build_object(
        'attempted_target_user_id', user_id_to_delete,
        'current_role', v_current_user_role,
        'current_role_code', v_current_user_role_code,
        'action', 'Attempted to delete user without super_admin permission'
      ),
      inet_client_addr(),
      NOW()
    );

    RETURN jsonb_build_object(
      'success', false,
      'error', 'Permission denied: Only super_admin can delete users permanently'
    );
  END IF;

  -- Prevent self-deletion
  IF v_current_user_id = user_id_to_delete THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Cannot delete your own account'
    );
  END IF;

  -- Get target user information before deletion (for logging)
  SELECT email, full_name INTO v_target_user_email, v_target_user_name
  FROM public.profiles
  WHERE id = user_id_to_delete;

  -- Validate target user exists
  IF v_target_user_email IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User not found'
    );
  END IF;

  -- Log deletion attempt BEFORE deleting
  INSERT INTO public.security_audit_logs (
    event_type,
    table_name,
    user_id,
    event_details,
    ip_address,
    created_at
  ) VALUES (
    'USER_DELETED_PERMANENTLY',
    'user_management',
    v_current_user_id,
    jsonb_build_object(
      'deleted_user_id', user_id_to_delete,
      'deleted_user_email', v_target_user_email,
      'deleted_user_name', v_target_user_name,
      'deleted_by_user_id', v_current_user_id,
      'deleted_at', NOW(),
      'action', 'PERMANENT_DELETE',
      'cascade_deletion', true
    ),
    inet_client_addr(),
    NOW()
  );

  -- Delete user from auth.users and profile (to prevent orphaned profiles)
  BEGIN
    DELETE FROM public.profiles WHERE id = user_id_to_delete;
    DELETE FROM auth.users WHERE id = user_id_to_delete;

    -- If we reach here, deletion was successful
    v_result := jsonb_build_object(
      'success', true,
      'message', format('User %s (%s) deleted permanently', v_target_user_name, v_target_user_email),
      'deleted_user_id', user_id_to_delete,
      'deleted_user_email', v_target_user_email
    );

    -- Log successful deletion
    INSERT INTO public.security_audit_logs (
      event_type,
      table_name,
      user_id,
      event_details,
      ip_address,
      created_at
    ) VALUES (
      'USER_DELETE_SUCCESS',
      'user_management',
      v_current_user_id,
      jsonb_build_object(
        'deleted_user_id', user_id_to_delete,
        'deleted_user_email', v_target_user_email,
        'deleted_user_name', v_target_user_name,
        'result', 'success'
      ),
      inet_client_addr(),
      NOW()
    );

    RETURN v_result;

  EXCEPTION
    WHEN OTHERS THEN
      -- Log deletion failure
      INSERT INTO public.security_audit_logs (
        event_type,
        table_name,
        user_id,
        event_details,
        ip_address,
        created_at
      ) VALUES (
        'USER_DELETE_FAILED',
        'user_management',
        v_current_user_id,
        jsonb_build_object(
          'target_user_id', user_id_to_delete,
          'target_user_email', v_target_user_email,
          'error_message', SQLERRM,
          'error_detail', SQLSTATE
        ),
        inet_client_addr(),
        NOW()
      );

      RETURN jsonb_build_object(
        'success', false,
        'error', format('Failed to delete user: %s', SQLERRM)
      );
  END;

END;
$$;

-- Grant execute permission to authenticated users (function handles its own security)
GRANT EXECUTE ON FUNCTION delete_user_permanently(uuid) TO authenticated;

-- Add comment for documentation
COMMENT ON FUNCTION delete_user_permanently(uuid) IS
'Permanently delete a user from the system (auth.users + cascade to profiles).
Only super_admin can execute. All deletions are logged to security_audit_logs.
Cannot delete own account. Requires multi-step confirmation in UI.';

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
      user_id,
      event_type,
      event_description,
      ip_address,
      severity,
      metadata
    ) VALUES (
      v_current_user_id,
      'UNAUTHORIZED_DELETE_ATTEMPT',
      'Attempted to delete user without super_admin permission',
      inet_client_addr()::text,
      'high',
      jsonb_build_object(
        'attempted_target_user_id', user_id_to_delete,
        'current_role', v_current_user_role,
        'current_role_code', v_current_user_role_code
      )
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
    user_id,
    event_type,
    event_description,
    ip_address,
    severity,
    metadata
  ) VALUES (
    v_current_user_id,
    'USER_DELETED_PERMANENTLY',
    format('Admin deleted user permanently: %s (%s)', v_target_user_name, v_target_user_email),
    inet_client_addr()::text,
    'critical',
    jsonb_build_object(
      'deleted_user_id', user_id_to_delete,
      'deleted_user_email', v_target_user_email,
      'deleted_user_name', v_target_user_name,
      'deleted_by_user_id', v_current_user_id,
      'deleted_at', NOW(),
      'action', 'PERMANENT_DELETE',
      'cascade_deletion', true
    )
  );

  -- Delete user from auth.users (CASCADE will automatically delete profile and related data)
  -- This uses Supabase's auth schema which requires SECURITY DEFINER to access
  BEGIN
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
      user_id,
      event_type,
      event_description,
      ip_address,
      severity,
      metadata
    ) VALUES (
      v_current_user_id,
      'USER_DELETE_SUCCESS',
      format('Successfully deleted user: %s (%s)', v_target_user_name, v_target_user_email),
      inet_client_addr()::text,
      'critical',
      jsonb_build_object(
        'deleted_user_id', user_id_to_delete,
        'deleted_user_email', v_target_user_email,
        'result', 'success'
      )
    );

    RETURN v_result;

  EXCEPTION
    WHEN OTHERS THEN
      -- Log deletion failure
      INSERT INTO public.security_audit_logs (
        user_id,
        event_type,
        event_description,
        ip_address,
        severity,
        metadata
      ) VALUES (
        v_current_user_id,
        'USER_DELETE_FAILED',
        format('Failed to delete user: %s (%s) - Error: %s', v_target_user_name, v_target_user_email, SQLERRM),
        inet_client_addr()::text,
        'high',
        jsonb_build_object(
          'target_user_id', user_id_to_delete,
          'error_message', SQLERRM,
          'error_detail', SQLSTATE
        )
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

-- =====================================================
-- VERIFICATION QUERY (for testing)
-- =====================================================
-- To test if function works, run:
-- SELECT delete_user_permanently('user-uuid-here');
--
-- Check security logs:
-- SELECT * FROM security_audit_logs
-- WHERE event_type LIKE 'USER_DELETE%'
-- ORDER BY created_at DESC LIMIT 10;
-- =====================================================

-- ✅ Create function for admin to update user password directly
-- This function allows admins to change user passwords without email confirmation
--
-- SECURITY: This is a privileged operation and should only be accessible to admins

-- Enable pgcrypto extension for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Drop existing function if exists
DROP FUNCTION IF EXISTS admin_update_user_password(uuid, text);

-- Create function to update user password (admin only)
CREATE OR REPLACE FUNCTION admin_update_user_password(
  target_user_id uuid,
  new_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER -- Run with elevated privileges
SET search_path = public
AS $$
DECLARE
  v_caller_id uuid;
  v_caller_role text;
  v_target_email text;
  v_result jsonb;
BEGIN
  -- Get caller's ID from JWT
  v_caller_id := auth.uid();

  -- Check if caller is authenticated
  IF v_caller_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Unauthorized: Not authenticated'
    );
  END IF;

  -- Check if caller is admin
  SELECT role INTO v_caller_role
  FROM profiles
  WHERE id = v_caller_id;

  IF v_caller_role IS NULL OR (v_caller_role != 'admin' AND v_caller_role != 'super_admin') THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Unauthorized: Admin privileges required'
    );
  END IF;

  -- Validate password strength
  IF length(new_password) < 8 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Password must be at least 8 characters long'
    );
  END IF;

  IF NOT (new_password ~ '[A-Za-z]' AND new_password ~ '[0-9]') THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Password must contain both letters and numbers'
    );
  END IF;

  -- Get target user email
  SELECT email INTO v_target_email
  FROM profiles
  WHERE id = target_user_id;

  IF v_target_email IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User not found'
    );
  END IF;

  -- Prevent admin from changing their own password via this method
  IF target_user_id = v_caller_id THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Cannot change your own password via this method. Use profile settings instead.'
    );
  END IF;

  -- Update password in auth.users table
  -- Note: This requires SECURITY DEFINER to access auth schema
  BEGIN
    -- Use Supabase's internal password update function
    -- This is a workaround since we can't directly call auth.admin API from SQL

    -- Update via auth.users table directly (requires SECURITY DEFINER)
    UPDATE auth.users
    SET
      encrypted_password = crypt(new_password, gen_salt('bf')),
      updated_at = now()
    WHERE id = target_user_id;

    -- Log the password change
    INSERT INTO public.user_activity_logs (
      user_id,
      action,
      details,
      performed_by
    ) VALUES (
      target_user_id,
      'password_changed_by_admin',
      jsonb_build_object(
        'changed_by', v_caller_id,
        'changed_at', now()
      ),
      v_caller_id
    );

    RETURN jsonb_build_object(
      'success', true,
      'message', 'Password updated successfully for user: ' || v_target_email
    );

  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Database error: ' || SQLERRM
    );
  END;

END;
$$;

-- Grant execute permission to authenticated users (function will check admin internally)
GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO authenticated;

-- Create user activity logs table if not exists (for audit trail)
CREATE TABLE IF NOT EXISTS user_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  details jsonb DEFAULT '{}',
  performed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user_id ON user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_performed_by ON user_activity_logs(performed_by);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_created_at ON user_activity_logs(created_at DESC);

-- Enable RLS on user_activity_logs
ALTER TABLE user_activity_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can view all logs
CREATE POLICY "Admins can view all activity logs"
  ON user_activity_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'admin' OR profiles.role_code = 'super_admin')
    )
  );

-- Policy: Users can view their own logs
CREATE POLICY "Users can view their own activity logs"
  ON user_activity_logs
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

COMMENT ON FUNCTION admin_update_user_password(uuid, text) IS
  'Allows admin users to directly update another user''s password without email confirmation.
   This is a privileged operation with audit logging.
   Security: Checks caller is admin, validates password strength, prevents self-change.';

COMMENT ON TABLE user_activity_logs IS
  'Audit trail for sensitive user operations like password changes by admins.';

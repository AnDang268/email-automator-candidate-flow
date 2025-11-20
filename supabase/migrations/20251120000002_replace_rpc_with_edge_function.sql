-- Drop the old RPC function that uses gen_salt (deprecated approach)
-- Replaced with Edge Function that uses Supabase Admin API

-- Drop the RPC function if it exists
DROP FUNCTION IF EXISTS admin_update_user_password(uuid, text);

-- Note: user_activity_logs table is still used by the Edge Function
-- So we keep it for audit trail

COMMENT ON TABLE user_activity_logs IS
  'Audit trail for sensitive user operations like password changes by admins.
   Used by admin-update-password Edge Function.';

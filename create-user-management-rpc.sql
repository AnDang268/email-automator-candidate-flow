-- Create RPC functions for user management to bypass triggers

-- Function to update user role without hr_actions
CREATE OR REPLACE FUNCTION update_user_role_safe(
  user_id uuid,
  new_role text,
  new_role_code text
) RETURNS void AS $$
BEGIN
  UPDATE profiles 
  SET role = new_role, role_code = new_role_code
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to toggle user status without hr_actions  
CREATE OR REPLACE FUNCTION toggle_user_status_safe(
  user_id uuid,
  new_status boolean
) RETURNS void AS $$
BEGIN
  UPDATE profiles 
  SET is_active = new_status
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION update_user_role_safe TO authenticated;
GRANT EXECUTE ON FUNCTION toggle_user_status_safe TO authenticated;
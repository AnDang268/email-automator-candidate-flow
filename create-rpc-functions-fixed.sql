-- Create RPC functions with proper error handling and permissions
-- Run this in Supabase SQL Editor

-- Drop existing functions if they exist (to recreate)
DROP FUNCTION IF EXISTS update_user_role_safe(uuid, text, text);
DROP FUNCTION IF EXISTS toggle_user_status_safe(uuid, boolean);

-- Create function to update user role
CREATE OR REPLACE FUNCTION update_user_role_safe(
    user_id uuid,
    new_role text,
    new_role_code text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result_row profiles%ROWTYPE;
BEGIN
    -- Update the profile
    UPDATE profiles 
    SET role = new_role, 
        role_code = new_role_code,
        updated_at = NOW()
    WHERE id = user_id
    RETURNING * INTO result_row;
    
    -- Check if update was successful
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'User not found');
    END IF;
    
    RETURN json_build_object('success', true, 'data', row_to_json(result_row));
    
EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- Create function to toggle user status
CREATE OR REPLACE FUNCTION toggle_user_status_safe(
    user_id uuid,
    new_status boolean
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result_row profiles%ROWTYPE;
BEGIN
    -- Update the profile status
    UPDATE profiles 
    SET is_active = new_status,
        updated_at = NOW()
    WHERE id = user_id
    RETURNING * INTO result_row;
    
    -- Check if update was successful
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'User not found');
    END IF;
    
    RETURN json_build_object('success', true, 'data', row_to_json(result_row));
    
EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION update_user_role_safe(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION toggle_user_status_safe(uuid, boolean) TO authenticated;

-- Grant execute permissions to service role
GRANT EXECUTE ON FUNCTION update_user_role_safe(uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION toggle_user_status_safe(uuid, boolean) TO service_role;

-- Test the functions exist
SELECT 'Functions created successfully!' as status;

SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_name IN ('update_user_role_safe', 'toggle_user_status_safe');
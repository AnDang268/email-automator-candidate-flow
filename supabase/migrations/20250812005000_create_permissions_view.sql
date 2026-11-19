-- Create permissions view for enhanced permissions system
-- This migration creates the missing view that useEnhancedPermissions hook needs

-- Drop existing view first
DROP VIEW IF EXISTS user_all_permissions;

-- Create a simple permissions view based on existing roles table
-- Using SECURITY INVOKER to enforce RLS policies of the querying user
CREATE VIEW user_all_permissions
WITH (security_invoker=true) AS
SELECT 
    p.id as user_id,
    p.email,
    p.role_code,
    'basic_access' as permission_code,
    'Basic System Access' as permission_name,
    'system' as module,
    true as has_permission,
    'role_based' as permission_source
FROM profiles p
WHERE p.is_active = true AND p.role_code IS NOT NULL

UNION ALL

-- HR Admin permissions
SELECT 
    p.id as user_id,
    p.email,
    p.role_code,
    'hr_admin' as permission_code,
    'HR Administration' as permission_name,
    'hr' as module,
    true as has_permission,
    'role_based' as permission_source
FROM profiles p
WHERE p.is_active = true AND p.role_code IN ('super_admin', 'hr_admin')

UNION ALL

-- Vote Show permissions
SELECT 
    p.id as user_id,
    p.email,
    p.role_code,
    'vote_show_admin' as permission_code,
    'Vote Show Administration' as permission_name,
    'vote_show' as module,
    true as has_permission,
    'role_based' as permission_source
FROM profiles p
WHERE p.is_active = true AND p.role_code IN ('super_admin', 'hr_admin')

UNION ALL

-- System admin permissions
SELECT 
    p.id as user_id,
    p.email,
    p.role_code,
    'system_admin' as permission_code,
    'System Administration' as permission_name,
    'system' as module,
    true as has_permission,
    'role_based' as permission_source
FROM profiles p
WHERE p.is_active = true AND p.role_code = 'super_admin';

-- Add RLS policy for the view
ALTER VIEW user_all_permissions OWNER TO postgres;

-- Grant access to authenticated users
GRANT SELECT ON user_all_permissions TO authenticated;

-- Comment
COMMENT ON VIEW user_all_permissions IS 'User permissions view for enhanced permission system';

-- Create vote_settings table if it doesn't exist (to fix the "No voting settings found" error)
CREATE TABLE IF NOT EXISTS vote_settings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    key text UNIQUE NOT NULL,
    value jsonb DEFAULT '{}'::jsonb,
    description text,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Insert default vote settings
INSERT INTO vote_settings (key, value, description) VALUES 
('voting_period', '{"start": null, "end": null, "is_active": false}', 'Voting period configuration'),
('scoring_weights', '{"performance": 20, "creativity": 20, "technical": 15, "audience": 15, "presentation": 15, "overall": 15}', 'Scoring criteria weights'),
('email_templates', '{"judge_invitation": {"subject": "Mời làm giám khảo Vote Show", "body": "Bạn được mời làm giám khảo..."}}', 'Email templates for voting'),
('system_config', '{"max_judges": 10, "allow_anonymous": false, "require_comments": true}', 'System configuration')
ON CONFLICT (key) DO NOTHING;

-- Enable RLS for vote_settings
ALTER TABLE vote_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for vote_settings
CREATE POLICY "Users can read vote settings" ON vote_settings
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage vote settings" ON vote_settings
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

COMMENT ON TABLE vote_settings IS 'Configuration settings for the voting system';
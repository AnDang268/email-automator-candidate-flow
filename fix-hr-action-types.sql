-- Fix hr_action_types to resolve user role update errors

-- Check if hr_action_types table exists and has required entries
SELECT * FROM hr_action_types;

-- If table doesn't exist or missing entries, create them
INSERT INTO hr_action_types (action_type, description) VALUES 
('USER_STATUS_CHANGE', 'Change user active/inactive status'),
('ROLE_CHANGE', 'Change user role/permissions')
ON CONFLICT (action_type) DO NOTHING;

-- Check the results
SELECT * FROM hr_action_types WHERE action_type IN ('USER_STATUS_CHANGE', 'ROLE_CHANGE');
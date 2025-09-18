-- Quick fix for hr_actions foreign key constraint
-- Run in Supabase SQL Editor

-- Option 1: DROP the problematic foreign key constraint (if it exists)
-- This allows hr_actions to insert without validation
ALTER TABLE hr_actions DROP CONSTRAINT IF EXISTS fk_hr_actions_action_type;

-- Option 2: Recreate the constraint properly
-- Assuming it should reference hr_action_types.code
ALTER TABLE hr_actions
ADD CONSTRAINT fk_hr_actions_action_type
FOREIGN KEY (action_type)
REFERENCES hr_action_types(code);

-- Option 3: If constraint should reference id instead, use this:
-- ALTER TABLE hr_actions
-- ADD CONSTRAINT fk_hr_actions_action_type
-- FOREIGN KEY (action_type)
-- REFERENCES hr_action_types(id);

-- Check if constraint now works
INSERT INTO hr_actions (application_id, action_type, old_value, new_value, performed_by, performed_at, source, metadata)
VALUES
('test-id', 'STATUS_CHANGE', 'PENDING', 'INTERVIEW', 'system', NOW(), 'test', '{}')
ON CONFLICT DO NOTHING;
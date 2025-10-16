-- Simple fix for hr_actions foreign key constraint
-- Just fix the constraint, no testing needed

-- Drop any existing wrong constraints
ALTER TABLE hr_actions DROP CONSTRAINT IF EXISTS fk_hr_actions_action_type;
ALTER TABLE hr_actions DROP CONSTRAINT IF EXISTS hr_actions_action_type_fkey;
ALTER TABLE hr_actions DROP CONSTRAINT IF EXISTS fk_hr_actions_action_type_id;

-- Create correct constraint referencing 'code' column (not 'id')
ALTER TABLE hr_actions
ADD CONSTRAINT fk_hr_actions_action_type
FOREIGN KEY (action_type)
REFERENCES hr_action_types(code);
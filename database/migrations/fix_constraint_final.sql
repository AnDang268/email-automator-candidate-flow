-- FINAL FIX: Correct foreign key constraint for hr_actions
-- The issue is that action_type stores VARCHAR codes like 'STATUS_CHANGE'
-- but foreign key might be referencing id (integer) instead of code (varchar)

-- Step 1: Check current constraint
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'hr_actions';

-- Step 2: Drop existing wrong constraint (if exists)
ALTER TABLE hr_actions DROP CONSTRAINT IF EXISTS fk_hr_actions_action_type;
ALTER TABLE hr_actions DROP CONSTRAINT IF EXISTS hr_actions_action_type_fkey;
ALTER TABLE hr_actions DROP CONSTRAINT IF EXISTS fk_hr_actions_action_type_id;

-- Step 3: Create correct constraint referencing 'code' column
ALTER TABLE hr_actions
ADD CONSTRAINT fk_hr_actions_action_type
FOREIGN KEY (action_type)
REFERENCES hr_action_types(code);

-- Step 4: Test the fix
INSERT INTO hr_actions (
    application_id,
    action_type,
    old_value,
    new_value,
    performed_by,
    performed_at,
    source,
    metadata
) VALUES (
    'test-uuid-123',
    'STATUS_CHANGE',
    'PENDING',
    'INTERVIEW',
    'system',
    NOW(),
    'test',
    '{}'::jsonb
) ON CONFLICT DO NOTHING;

-- Step 5: Clean up test data
DELETE FROM hr_actions WHERE application_id = 'test-uuid-123';
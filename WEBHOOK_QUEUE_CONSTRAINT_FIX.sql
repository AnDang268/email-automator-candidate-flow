-- COMPREHENSIVE WEBHOOK QUEUE CONSTRAINT FIX
-- This script fixes the constraint violation error shown in the Vietnamese error message:
-- "violates check constraint webhook_queue_operation_check"
-- 
-- INSTRUCTIONS: Run this script in your Supabase SQL Editor
-- Date: January 31, 2025

-- Step 1: Check current constraint state
SELECT 
    'CURRENT CONSTRAINT STATE:' as info,
    conname as constraint_name,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'public.webhook_queue'::regclass 
AND contype = 'c'
AND conname = 'webhook_queue_operation_check';

-- Step 2: Check current column definition  
SELECT 
    'CURRENT COLUMN STATE:' as info,
    column_name,
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
AND column_name = 'operation';

-- Step 3: Drop existing constraint (this is safe - it will be recreated)
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 4: Increase column length to handle longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 5: Add comprehensive constraint with ALL operations used in your system
-- This includes all operations found in your codebase and migration files
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    -- Standard database operations
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    
    -- Email automation operations (these were missing and causing the error)
    'SEND_EMAIL',                -- General email sending
    'SEND_ACTIVATION_EMAIL',     -- User activation emails
    'SEND_PASSWORD_RESET',       -- Password reset emails
    'SEND_FORGOT_PASSWORD',      -- Forgot password emails
    'SEND_PASSWORD',             -- Temporary password emails  
    'SEND_WELCOME'               -- Welcome emails for new users
));

-- Step 6: Create performance indexes for better webhook processing
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status 
ON public.webhook_queue(operation, processed) 
WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) 
WHERE processed = false;

-- Step 7: Clean up any test data that might exist
DELETE FROM public.webhook_queue WHERE table_name = 'test_table';

-- Step 8: Verification - show the updated constraint
SELECT 
    '=== CONSTRAINT FIX APPLIED SUCCESSFULLY ===' as result,
    conname as constraint_name,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';

-- Step 9: Show updated column definition
SELECT 
    '=== UPDATED COLUMN DEFINITION ===' as result,
    column_name,
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
AND column_name = 'operation';

-- Success message
SELECT '✅ WEBHOOK CONSTRAINT FIX COMPLETED!' as message,
       'You can now update candidate statuses without constraint violations.' as details;

-- What this fix does:
-- 1. Removes the old restrictive constraint
-- 2. Increases the operation column size from varchar(20/50) to varchar(100)
-- 3. Adds a new constraint that includes ALL 9 operations:
--    - INSERT, UPDATE, DELETE (standard DB operations)
--    - SEND_EMAIL (general email sending)
--    - SEND_ACTIVATION_EMAIL (user activation)
--    - SEND_PASSWORD_RESET (password reset)
--    - SEND_FORGOT_PASSWORD (forgot password)
--    - SEND_PASSWORD (temporary passwords)
--    - SEND_WELCOME (welcome emails)
-- 4. Adds performance indexes for better webhook processing
-- 5. Cleans up any test data

-- Expected result: 
-- The Vietnamese error "violates check constraint webhook_queue_operation_check" 
-- will no longer occur when updating candidate statuses or sending emails.
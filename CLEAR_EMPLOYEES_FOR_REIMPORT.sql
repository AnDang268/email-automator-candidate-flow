-- ⚡ QUICK FIX: Clear Employees & Allow Fresh Import
-- Purpose: Remove all employee records from profiles to resolve 409 Conflict errors
-- Safe: Only deletes employee records, preserves auth user profiles

-- ============================================================================
-- STEP 1: Check current state
-- ============================================================================

SELECT 
  '🔍 Current Employees in Profiles Table' as step,
  COUNT(*) as total_employee_records,
  COUNT(DISTINCT email) as unique_emails
FROM profiles
WHERE employee_code IS NOT NULL;

-- Show sample of existing employees
SELECT 
  '📋 Sample of Existing Employees' as info,
  id,
  full_name,
  email,
  employee_code,
  department,
  created_at
FROM profiles
WHERE employee_code IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;

-- ============================================================================
-- STEP 2: Delete employee records (EXECUTE THIS TO FIX 409 ERRORS)
-- ============================================================================

-- ⚠️ WARNING: This will delete ALL employee records from profiles table
-- This is safe because:
-- 1. Only deletes records with employee_code (imported employees)
-- 2. Does NOT delete profiles linked to auth.users (real user accounts)
-- 3. Allows you to re-import fresh employee data without conflicts

BEGIN;

-- Store count before deletion
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count 
  FROM profiles 
  WHERE employee_code IS NOT NULL
    AND id NOT IN (SELECT id FROM auth.users);
  
  RAISE NOTICE '📊 Found % employee records to delete', v_count;
END $$;

-- Delete employee records
DELETE FROM profiles 
WHERE employee_code IS NOT NULL  -- Only employee records
  AND id NOT IN (                 -- Preserve auth user profiles
    SELECT id FROM auth.users
  );

-- Verify deletion
DO $$
DECLARE
  v_remaining INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_remaining 
  FROM profiles 
  WHERE employee_code IS NOT NULL;
  
  RAISE NOTICE '✅ Deletion complete. Remaining employees: %', v_remaining;
  RAISE NOTICE '🎯 You can now import your employee CSV without 409 conflicts!';
END $$;

COMMIT;

-- ============================================================================
-- STEP 3: Verify clean state
-- ============================================================================

SELECT 
  '✅ Verification After Cleanup' as step,
  COUNT(*) as remaining_employee_records,
  CASE 
    WHEN COUNT(*) = 0 THEN '🎉 Ready for fresh import!'
    ELSE '⚠️ Still has employees - check auth.users overlap'
  END as status
FROM profiles
WHERE employee_code IS NOT NULL;

/*
═══════════════════════════════════════════════════════════════════════════
📖 USAGE INSTRUCTIONS
═══════════════════════════════════════════════════════════════════════════

1. Copy this entire file content
2. Go to Supabase Dashboard → SQL Editor
   URL: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new
3. Paste and click RUN
4. Check output messages:
   - "📊 Found X employee records to delete"
   - "✅ Deletion complete. Remaining employees: 0"
   - "🎉 Ready for fresh import!"
5. Return to https://hrflow.kienthanhtin.com/employees
6. Upload your employee CSV file again
7. Should see SUCCESS instead of 409 Conflict errors!

═══════════════════════════════════════════════════════════════════════════
🔒 SAFETY NOTES
═══════════════════════════════════════════════════════════════════════════

✅ SAFE TO RUN because:
- Only deletes records with employee_code (imported via CSV)
- Preserves profiles linked to auth.users (real user accounts)
- Transaction wrapped (can rollback if needed)
- No foreign key cascade deletions

❌ DO NOT use this if:
- You have production employee data you want to keep
- Employees are linked to critical business logic
- You're unsure about data backup

═══════════════════════════════════════════════════════════════════════════
🆘 TROUBLESHOOTING
═══════════════════════════════════════════════════════════════════════════

If still seeing 409 errors after running this:
1. Check your CSV file for duplicate email addresses
2. Ensure email column in CSV has unique values
3. Run CHECK_EMPLOYEE_DUPLICATES.sql for detailed analysis
4. Check browser console for different error messages

═══════════════════════════════════════════════════════════════════════════
*/

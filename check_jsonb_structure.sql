-- ===========================================================================
-- CHECK AND FIX JSONB STRUCTURE
-- ===========================================================================
-- This query checks if the JSONB structure matches what frontend expects
-- ===========================================================================

-- Show current JSONB structure for super_admin
SELECT
    'CURRENT JSONB STRUCTURE' as info,
    code,
    jsonb_pretty(permissions) as current_permissions
FROM roles
WHERE code = 'super_admin';

-- Expected structure should be:
-- {
--   "email_automation": {
--     "worker": {
--       "view": true,
--       "edit": true
--     },
--     "scheduled": {
--       "view": true,
--       "add": true,
--       "edit": true,
--       "delete": true
--     }
--   }
-- }

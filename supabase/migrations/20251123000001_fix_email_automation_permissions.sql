-- ===========================================================================
-- FIX EMAIL AUTOMATION PERMISSIONS
-- ===========================================================================
-- This migration ensures all roles have proper email_automation permissions
-- so that scheduled email features are visible in the UI
-- ===========================================================================

-- =============================================================================
-- 1. Update Super Admin role with email_automation permissions
-- =============================================================================

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{email_automation}',
    '{"view": true, "add": true, "edit": true, "delete": true}'::jsonb,
    true
)
WHERE code = 'super_admin';

-- =============================================================================
-- 2. Update HR Admin role with email_automation permissions
-- =============================================================================

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{email_automation}',
    '{"view": true, "add": true, "edit": true, "delete": false}'::jsonb,
    true
)
WHERE code = 'hr_admin';

-- =============================================================================
-- 3. Update HR Staff role with email_automation permissions
-- =============================================================================

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{email_automation}',
    '{"view": true, "add": true, "edit": true, "delete": false}'::jsonb,
    true
)
WHERE code = 'hr_staff';

-- =============================================================================
-- 4. Update Admin role with email_automation permissions
-- =============================================================================

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{email_automation}',
    '{"view": true, "add": true, "edit": true, "delete": true}'::jsonb,
    true
)
WHERE code = 'admin';

-- =============================================================================
-- 5. Add other necessary permissions for complete functionality
-- =============================================================================

-- Add routing_templates permissions
UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{routing_templates}',
    '{"view": true, "add": true, "edit": true, "delete": true}'::jsonb,
    true
)
WHERE code IN ('super_admin', 'admin');

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{routing_templates}',
    '{"view": true, "add": false, "edit": false, "delete": false}'::jsonb,
    true
)
WHERE code IN ('hr_admin', 'hr_staff');

-- Add master_data permissions
UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{master_data}',
    '{"view": true, "add": true, "edit": true, "delete": true}'::jsonb,
    true
)
WHERE code IN ('super_admin', 'admin');

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{master_data}',
    '{"view": true, "add": false, "edit": false, "delete": false}'::jsonb,
    true
)
WHERE code IN ('hr_admin', 'hr_staff');

-- Add analytics permissions
UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{analytics}',
    '{"view": true, "add": false, "edit": false, "delete": false, "export": true}'::jsonb,
    true
)
WHERE code IN ('super_admin', 'admin', 'hr_admin');

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{analytics}',
    '{"view": true, "add": false, "edit": false, "delete": false, "export": false}'::jsonb,
    true
)
WHERE code = 'hr_staff';

-- Add evaluation permissions
UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{evaluation}',
    '{"view": true, "add": true, "edit": true, "delete": true, "export": true}'::jsonb,
    true
)
WHERE code IN ('super_admin', 'admin', 'hr_admin');

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{evaluation}',
    '{"view": true, "add": true, "edit": true, "delete": false, "export": false}'::jsonb,
    true
)
WHERE code = 'hr_staff';

-- Add calendar permissions
UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{calendar}',
    '{"view": true, "add": true, "edit": true, "delete": true}'::jsonb,
    true
)
WHERE code IN ('super_admin', 'admin', 'hr_admin');

UPDATE public.roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{calendar}',
    '{"view": true, "add": true, "edit": true, "delete": false}'::jsonb,
    true
)
WHERE code = 'hr_staff';

-- =============================================================================
-- 6. Update granular Vote Show permissions for better tab control
-- =============================================================================

UPDATE public.roles
SET permissions = jsonb_set(
    jsonb_set(
        jsonb_set(
            jsonb_set(
                jsonb_set(
                    COALESCE(permissions, '{}'::jsonb),
                    '{vote_show,dashboard}',
                    '{"view": true}'::jsonb,
                    true
                ),
                '{vote_show,results}',
                '{"view": true, "export": true}'::jsonb,
                true
            ),
            '{vote_show,admin}',
            '{"view": true, "settings": {"view": true, "edit": true}, "judges": {"view": true, "add": true, "edit": true, "delete": true, "invite": true}, "acts": {"view": true, "add": true, "edit": true, "delete": true, "reorder": true}, "categories": {"view": true, "add": true, "edit": true, "delete": true}}'::jsonb,
            true
        ),
        '{vote_show,analytics}',
        '{"view": true, "export": true}'::jsonb,
        true
    ),
    '{vote_show,view}',
    'true'::jsonb,
    true
)
WHERE code IN ('super_admin', 'hr_admin', 'vote_admin');

-- HR Staff gets view-only access to Vote Show
UPDATE public.roles
SET permissions = jsonb_set(
    jsonb_set(
        jsonb_set(
            COALESCE(permissions, '{}'::jsonb),
            '{vote_show,dashboard}',
            '{"view": true}'::jsonb,
            true
        ),
        '{vote_show,results}',
        '{"view": true, "export": false}'::jsonb,
        true
    ),
    '{vote_show,view}',
    'true'::jsonb,
    true
)
WHERE code = 'hr_staff';

-- Regular users get limited Vote Show access
UPDATE public.roles
SET permissions = jsonb_set(
    jsonb_set(
        COALESCE(permissions, '{}'::jsonb),
        '{vote_show,dashboard}',
        '{"view": true}'::jsonb,
        true
    ),
    '{vote_show,view}',
    'true'::jsonb,
    true
)
WHERE code = 'user';

-- =============================================================================
-- 7. Log the changes
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ EMAIL AUTOMATION PERMISSIONS FIXED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Updated permissions for:';
    RAISE NOTICE '  ✓ email_automation (Scheduled Emails)';
    RAISE NOTICE '  ✓ routing_templates';
    RAISE NOTICE '  ✓ master_data';
    RAISE NOTICE '  ✓ analytics';
    RAISE NOTICE '  ✓ evaluation';
    RAISE NOTICE '  ✓ calendar';
    RAISE NOTICE '  ✓ vote_show (granular permissions)';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Users should now be able to:';
    RAISE NOTICE '  - See "Email đã đặt lịch" tab in Dashboard';
    RAISE NOTICE '  - Access Scheduled Email Worker settings';
    RAISE NOTICE '  - View and manage all category tabs';
    RAISE NOTICE '  - Access Vote Show admin tabs with proper permissions';
    RAISE NOTICE '==========================================';
END $$;

-- Migration to add 'bulk_printing' permission to existing roles
-- This ensures the permissions are explicitly stored in the database, matching the frontend defaults

-- 1. Super Admin, Admin, HR Admin: Full Access
UPDATE public.roles
SET permissions = jsonb_set(
    permissions,
    '{bulk_printing}',
    '{"view": true, "add": true, "edit": true, "delete": true}'::jsonb
)
WHERE role_code IN ('super_admin', 'admin', 'hr_admin');

-- 2. HR Staff: View/Add/Reference Only (No Edit Settings, No Delete)
UPDATE public.roles
SET permissions = jsonb_set(
    permissions,
    '{bulk_printing}',
    '{"view": true, "add": true, "edit": false, "delete": false}'::jsonb
)
WHERE role_code = 'hr_staff';

-- 3. Other roles (optional/default deny):
-- For now, we only explicitly enable for the above.

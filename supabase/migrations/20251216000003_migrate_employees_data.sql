-- =============================================================================
-- Migration: Migrate employee data from profiles to employees table
-- Purpose: Move existing employee records to dedicated employees table
-- =============================================================================

-- Step 1: Migrate existing employee data from profiles to employees
-- Only migrate records that have employee_code (employees)
INSERT INTO public.employees (
    id,
    employee_code,
    full_name,
    email,
    phone,
    position,
    department,
    team,
    office_location,
    hire_date,
    employment_status,
    source,
    user_id,
    created_at,
    updated_at
)
SELECT
    gen_random_uuid() as id, -- New UUID for employee record
    p.employee_code,
    p.full_name,
    p.email,
    p.phone,
    p.position,
    p.department,
    p.team,
    p.office_location,
    p.hire_date::date,
    COALESCE(p.employment_status, 'ACTIVE'),
    CASE
        WHEN p.is_system_user = true THEN 'MANUAL'::text -- Has auth account, probably created manually
        ELSE 'IMPORT'::text -- No auth account, probably imported
    END as source,
    CASE
        WHEN p.is_system_user = true THEN p.id -- Link to user if has auth account
        ELSE NULL
    END as user_id,
    p.created_at,
    p.updated_at
FROM public.profiles p
WHERE p.employee_code IS NOT NULL -- Only migrate employees
ON CONFLICT (employee_code) DO NOTHING; -- Skip if already exists

-- Step 2: Update profiles to link back to employees
-- Link profiles.employee_id to the newly created employee records
UPDATE public.profiles p
SET employee_id = e.id
FROM public.employees e
WHERE p.employee_code = e.employee_code
AND p.employee_code IS NOT NULL
AND p.employee_id IS NULL;

-- Step 3: Report migration results
DO $$
DECLARE
    migrated_count INT;
    linked_count INT;
BEGIN
    SELECT COUNT(*) INTO migrated_count FROM public.employees;
    SELECT COUNT(*) INTO linked_count FROM public.profiles WHERE employee_id IS NOT NULL;

    RAISE NOTICE '📊 Migration Results:';
    RAISE NOTICE '   ✅ Employees created: %', migrated_count;
    RAISE NOTICE '   🔗 Profiles linked: %', linked_count;
    RAISE NOTICE '';
    RAISE NOTICE '💡 Next steps:';
    RAISE NOTICE '   1. EmployeeManagement should now query employees table';
    RAISE NOTICE '   2. UserManagement continues to query profiles table';
    RAISE NOTICE '   3. When creating user from employee, link employee_id <-> user_id';
END $$;

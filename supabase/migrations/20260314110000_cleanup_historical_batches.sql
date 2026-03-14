-- ==========================================
-- Migration: Cleanup Historical Batches (V4)
-- Purpose: Group existing resources into batches using Cases A, B, and C
-- Fixed: Explicit cast to text in COALESCE to avoid UUID/TEXT mismatch
-- ==========================================

DO $$
DECLARE
    r RECORD;
    v_batch_id TEXT;
BEGIN
    -- CASE A: Group by employee identifiers + allocated_date (Most accurate)
    FOR r IN (
        SELECT COALESCE(employee_id::text, user_id::text) as emp_key, allocated_date
        FROM public.user_resources
        WHERE batch_id IS NULL
          AND (employee_id IS NOT NULL OR user_id IS NOT NULL)
          AND allocated_date IS NOT NULL
        GROUP BY COALESCE(employee_id::text, user_id::text), allocated_date
        HAVING COUNT(*) > 1
    ) LOOP
        v_batch_id := 'batch-A-' || TO_CHAR(r.allocated_date, 'YYYYMMDD') || '-' || SUBSTR(gen_random_uuid()::text, 1, 8);
        
        UPDATE public.user_resources
        SET 
            batch_id = v_batch_id,
            assigned_at = allocated_date::timestamp with time zone
        WHERE (employee_id::text = r.emp_key OR user_id::text = r.emp_key)
            AND allocated_date = r.allocated_date
            AND batch_id IS NULL;
    END LOOP;

    -- CASE B: Fallback to created_at if allocated_date is missing
    FOR r IN (
        SELECT COALESCE(employee_id::text, user_id::text) as emp_key, (created_at::DATE) as created_date
        FROM public.user_resources
        WHERE batch_id IS NULL
          AND (employee_id IS NOT NULL OR user_id IS NOT NULL)
          AND allocated_date IS NULL
        GROUP BY COALESCE(employee_id::text, user_id::text), (created_at::DATE)
        HAVING COUNT(*) > 1
    ) LOOP
        v_batch_id := 'batch-B-' || TO_CHAR(r.created_date, 'YYYYMMDD') || '-' || SUBSTR(gen_random_uuid()::text, 1, 8);
        
        UPDATE public.user_resources
        SET 
            batch_id = v_batch_id,
            assigned_at = created_at
        WHERE (employee_id::text = r.emp_key OR user_id::text = r.emp_key)
            AND (created_at::DATE) = r.created_date
            AND allocated_date IS NULL
            AND batch_id IS NULL;
    END LOOP;

    -- CASE C: Every remaining orphaned resource gets its own batch
    UPDATE public.user_resources
    SET 
        batch_id = 'batch-C-' || TO_CHAR(COALESCE(allocated_date, created_at::DATE), 'YYYYMMDD') || '-' || SUBSTR(gen_random_uuid()::text, 1, 8),
        assigned_at = COALESCE(allocated_date::timestamp with time zone, created_at)
    WHERE batch_id IS NULL;

END $$;

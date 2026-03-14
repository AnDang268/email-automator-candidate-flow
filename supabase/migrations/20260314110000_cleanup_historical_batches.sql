-- ==========================================
-- Migration: Cleanup Historical Batches
-- Purpose: Group existing resources with same date/employee into a batch
-- ==========================================

DO $$
DECLARE
    r RECORD;
    v_batch_id TEXT;
BEGIN
    -- 1. Group by employee_id + allocated_date
    FOR r IN (
        SELECT employee_id, allocated_date, employee_name
        FROM public.user_resources
        WHERE batch_id IS NULL
          AND employee_id IS NOT NULL
        GROUP BY employee_id, allocated_date, employee_name
        HAVING COUNT(*) > 1
    ) LOOP
        -- Generate unique batch ID
        v_batch_id := 'batch-' || TO_CHAR(r.allocated_date, 'YYYYMMDD') || '-' || SUBSTR(gen_random_uuid()::text, 1, 8);
        
        -- Update the records
        UPDATE public.user_resources
        SET 
            batch_id = v_batch_id,
            assigned_at = allocated_date::timestamp with time zone,
            it_name = it_name, -- preserve existing if any
            sender_name = sender_name -- preserve existing if any
        WHERE employee_id = r.employee_id
          AND allocated_date = r.allocated_date
          AND batch_id IS NULL;
    END LOOP;

    -- 2. Group by employee_name + allocated_date (for those without employee_id)
    FOR r IN (
        SELECT employee_name, allocated_date
        FROM public.user_resources
        WHERE batch_id IS NULL
          AND employee_id IS NULL
        GROUP BY employee_name, allocated_date
        HAVING COUNT(*) > 1
    ) LOOP
        -- Generate unique batch ID
        v_batch_id := 'batch-' || TO_CHAR(r.allocated_date, 'YYYYMMDD') || '-' || SUBSTR(gen_random_uuid()::text, 1, 8);
        
        -- Update the records
        UPDATE public.user_resources
        SET 
            batch_id = v_batch_id,
            assigned_at = allocated_date::timestamp with time zone
        WHERE employee_name = r.employee_name
          AND allocated_date = r.allocated_date
          AND employee_id IS NULL
          AND batch_id IS NULL;
    END LOOP;
END $$;

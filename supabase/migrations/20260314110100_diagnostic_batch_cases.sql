-- ==========================================
-- Diagnostic: Grouping Strategy Analysis (V3)
-- Purpose: Identify totals for Case A, B, and C
-- Fixed: Explicit cast to text in COALESCE to avoid UUID/TEXT mismatch
-- ==========================================

WITH base_data AS (
    SELECT 
        id,
        COALESCE(employee_id::text, user_id::text, 'unknown') as employee_identifier,
        allocated_date,
        created_at::DATE as created_date
    FROM public.user_resources
    WHERE batch_id IS NULL
),
cases AS (
    SELECT 
        id,
        CASE 
            WHEN allocated_date IS NOT NULL THEN 'Case A: allocated_date exist'
            WHEN created_date IS NOT NULL THEN 'Case B: created_at fallback'
            ELSE 'Case C: Single Asset'
        END as data_case
    FROM base_data
)
SELECT 
    data_case,
    COUNT(*) as total_records
FROM cases
GROUP BY data_case
ORDER BY data_case;

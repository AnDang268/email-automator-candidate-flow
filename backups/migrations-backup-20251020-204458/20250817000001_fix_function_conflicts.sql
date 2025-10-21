-- =============================================================================
-- FIX FUNCTION CONFLICTS 
-- =============================================================================
-- Drop existing function and recreate with correct return type
-- =============================================================================

-- Drop existing function that has conflicting return type
DROP FUNCTION IF EXISTS public.get_candidates_with_applications_safe();

-- Recreate with jsonb return type
CREATE OR REPLACE FUNCTION public.get_candidates_with_applications_safe()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb;
    candidates_data jsonb;
BEGIN
    -- Try to get candidates with applications
    BEGIN
        SELECT jsonb_agg(
            jsonb_build_object(
                'id', c.id,
                'full_name', c.full_name,
                'email', c.email,
                'phone', c.phone,
                'cv_url', c.cv_url,
                'created_at', c.created_at,
                'updated_at', c.updated_at,
                'application', CASE 
                    WHEN a.id IS NOT NULL THEN jsonb_build_object(
                        'id', a.id,
                        'status', a.status,
                        'position', a.position,
                        'department', a.department,
                        'priority', a.priority,
                        'created_at', a.created_at,
                        'updated_at', a.updated_at
                    )
                    ELSE NULL
                END
            )
        ) INTO candidates_data
        FROM public.candidates c
        LEFT JOIN public.applications a ON c.id = a.candidate_id
        ORDER BY c.created_at DESC;
        
        result := jsonb_build_object(
            'success', true,
            'data', COALESCE(candidates_data, '[]'::jsonb),
            'count', jsonb_array_length(COALESCE(candidates_data, '[]'::jsonb)),
            'timestamp', NOW()
        );
        
    EXCEPTION WHEN OTHERS THEN
        result := jsonb_build_object(
            'success', false,
            'error', SQLERRM,
            'data', '[]'::jsonb,
            'count', 0,
            'timestamp', NOW()
        );
    END;
    
    RETURN result;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_candidates_with_applications_safe() TO authenticated;
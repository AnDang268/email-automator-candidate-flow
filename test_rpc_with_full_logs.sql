-- Test RPC with full logging - COPY ALL OUTPUT including NOTICES

DO $$
DECLARE
    test_result JSONB;
    module_count INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FULL RPC TEST WITH LOGGING';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    
    -- Call RPC
    SELECT get_permission_structure() INTO test_result;
    
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'RESULTS:';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Result JSON: %', test_result;
    RAISE NOTICE 'Result type: %', jsonb_typeof(test_result);
    RAISE NOTICE 'Is empty object: %', (test_result = '{}'::jsonb);
    RAISE NOTICE 'Object keys: %', (SELECT string_agg(key, ', ') FROM jsonb_object_keys(test_result) as key);
    
    SELECT COUNT(*) INTO module_count FROM jsonb_object_keys(test_result);
    RAISE NOTICE 'Total modules: %', module_count;
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    
END $$;

-- Also show the result
SELECT get_permission_structure() as result;

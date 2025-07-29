-- Test webhook_queue operations and cleanup
DO $$
DECLARE
    op text;
    test_operations text[] := ARRAY[
        'INSERT', 'UPDATE', 'DELETE', 
        'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET',
        'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
    ];
BEGIN
    -- Insert test records
    FOREACH op IN ARRAY test_operations LOOP
        INSERT INTO public.webhook_queue (table_name, operation, payload, processed) 
        VALUES ('test_constraint_' || op, op, '{}', true);
        
        RAISE NOTICE 'Inserted test record for operation: %', op;
    END LOOP;
    
    -- Verify the inserts worked
    RAISE NOTICE 'Total test records inserted: %', 
        (SELECT COUNT(*) FROM public.webhook_queue WHERE table_name LIKE 'test_constraint_%');
    
    -- Clean up test data
    DELETE FROM public.webhook_queue WHERE table_name LIKE 'test_constraint_%';
    
    RAISE NOTICE 'Test completed successfully - all test data cleaned up';
END $$;
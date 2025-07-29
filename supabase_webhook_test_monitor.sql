-- TEST AND MONITORING SCRIPTS FOR WEBHOOK QUEUE SYSTEM
-- Use these scripts to test and monitor the enhanced webhook system

-- 1. Test webhook creation with validation
DO $$
DECLARE
    test_webhook_id UUID;
    validation_result RECORD;
BEGIN
    -- Test valid email payload
    SELECT * INTO validation_result FROM public.validate_email_payload(
        jsonb_build_object(
            'candidate_email', 'test@example.com',
            'candidate_name', 'John Doe',
            'template_code', 'TEMPLATE_INTERVIEW_INVITATION'
        )
    );
    
    RAISE NOTICE 'Validation test 1 - Valid payload: % (message: %)', 
        validation_result.is_valid, validation_result.error_message;
    
    -- Test invalid email payload
    SELECT * INTO validation_result FROM public.validate_email_payload(
        jsonb_build_object(
            'candidate_email', 'invalid-email',
            'candidate_name', '',
            'template_code', 'TEMPLATE_INTERVIEW_INVITATION'
        )
    );
    
    RAISE NOTICE 'Validation test 2 - Invalid payload: % (message: %)', 
        validation_result.is_valid, validation_result.error_message;
    
    -- Create test webhook entry
    BEGIN
        test_webhook_id := public.create_webhook_entry(
            'applications',
            'SEND_EMAIL',
            jsonb_build_object(
                'application_id', '12345',
                'candidate_id', '67890',
                'candidate_email', 'test@example.com',
                'candidate_name', 'Test Candidate',
                'template_code', 'TEMPLATE_INTERVIEW_INVITATION',
                'status', 'INTERVIEW',
                'position', 'Software Engineer',
                'webhook_type', 'test_webhook'
            ),
            3
        );
        
        RAISE NOTICE 'Created test webhook: %', test_webhook_id;
        
        -- Clean up test data
        DELETE FROM public.webhook_queue WHERE id = test_webhook_id;
        RAISE NOTICE 'Cleaned up test webhook';
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Test webhook creation failed: %', SQLERRM;
    END;
END $$;

-- 2. Monitor current webhook queue status
SELECT 
    'CURRENT QUEUE STATUS' as info,
    operation,
    processed,
    COUNT(*) as count,
    MIN(created_at) as oldest,
    MAX(created_at) as newest,
    ROUND(AVG(attempts), 2) as avg_attempts
FROM public.webhook_queue
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY operation, processed
ORDER BY operation, processed;

-- 3. Get detailed stats
SELECT 'DETAILED STATISTICS' as info, * FROM public.get_webhook_stats();

-- 4. Check for stuck webhooks (older than 10 minutes, not processed)
SELECT 
    'STUCK WEBHOOKS' as info,
    id,
    operation,
    created_at,
    attempts,
    max_attempts,
    error_message,
    payload->>'candidate_email' as email,
    payload->>'template_code' as template
FROM public.webhook_queue
WHERE processed = false
AND created_at < NOW() - INTERVAL '10 minutes'
AND attempts < max_attempts
ORDER BY created_at ASC;

-- 5. Recent errors (last 2 hours)
SELECT 
    'RECENT ERRORS' as info,
    id,
    operation,
    created_at,
    processed_at,
    attempts,
    error_message,
    payload->>'candidate_email' as email
FROM public.webhook_queue
WHERE error_message IS NOT NULL
AND created_at > NOW() - INTERVAL '2 hours'
ORDER BY created_at DESC
LIMIT 10;

-- 6. Performance metrics (last 24 hours)
WITH performance_metrics AS (
    SELECT 
        COUNT(*) as total_webhooks,
        COUNT(*) FILTER (WHERE processed = true) as processed_webhooks,
        COUNT(*) FILTER (WHERE processed = true AND error_message IS NULL) as successful_webhooks,
        COUNT(*) FILTER (WHERE processed = true AND error_message IS NOT NULL) as failed_webhooks,
        ROUND(AVG(EXTRACT(EPOCH FROM (processed_at - created_at))), 2) as avg_processing_time_seconds,
        ROUND(AVG(attempts) FILTER (WHERE processed = true), 2) as avg_attempts
    FROM public.webhook_queue
    WHERE created_at > NOW() - INTERVAL '24 hours'
)
SELECT 
    'PERFORMANCE METRICS (24h)' as info,
    total_webhooks,
    processed_webhooks,
    successful_webhooks,
    failed_webhooks,
    ROUND((successful_webhooks::float / NULLIF(processed_webhooks, 0) * 100), 2) as success_rate_percent,
    avg_processing_time_seconds,
    avg_attempts
FROM performance_metrics;

-- 7. Function to manually trigger processing of stuck webhooks
CREATE OR REPLACE FUNCTION public.manual_webhook_recovery()
RETURNS TABLE(recovered_count INTEGER, error_count INTEGER, details TEXT) AS $$
DECLARE
    stuck_webhook RECORD;
    recovered INTEGER := 0;
    errored INTEGER := 0;
    details_text TEXT := '';
BEGIN
    -- Process webhooks stuck for more than 5 minutes
    FOR stuck_webhook IN 
        SELECT * FROM public.webhook_queue 
        WHERE processed = false 
        AND created_at < NOW() - INTERVAL '5 minutes'
        AND attempts < max_attempts
        ORDER BY created_at ASC
        LIMIT 20
    LOOP
        BEGIN
            -- Reset the webhook for retry
            UPDATE public.webhook_queue
            SET attempts = 0,
                error_message = 'Manually recovered - reset for retry'
            WHERE id = stuck_webhook.id;
            
            recovered := recovered + 1;
            details_text := details_text || 'Recovered: ' || stuck_webhook.id || ' (' || stuck_webhook.operation || '); ';
            
        EXCEPTION WHEN OTHERS THEN
            errored := errored + 1;
            details_text := details_text || 'Error recovering: ' || stuck_webhook.id || ' - ' || SQLERRM || '; ';
        END;
    END LOOP;
    
    RETURN QUERY SELECT recovered, errored, details_text;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 8. Run recovery function
SELECT 'MANUAL RECOVERY RESULTS' as info, * FROM public.manual_webhook_recovery();

-- 9. Create a monitoring view for easy dashboard access
CREATE OR REPLACE VIEW public.webhook_dashboard AS
SELECT 
    -- Current queue status
    (SELECT COUNT(*) FROM public.webhook_queue WHERE processed = false) as pending_webhooks,
    (SELECT COUNT(*) FROM public.webhook_queue WHERE processed = false AND created_at < NOW() - INTERVAL '5 minutes') as stuck_webhooks,
    (SELECT COUNT(*) FROM public.webhook_queue WHERE processed = true AND DATE(processed_at) = CURRENT_DATE) as processed_today,
    (SELECT COUNT(*) FROM public.webhook_queue WHERE error_message IS NOT NULL AND DATE(created_at) = CURRENT_DATE) as errors_today,
    
    -- Performance metrics
    (SELECT ROUND(AVG(EXTRACT(EPOCH FROM (processed_at - created_at))), 2) 
     FROM public.webhook_queue 
     WHERE processed = true AND processed_at > NOW() - INTERVAL '24 hours') as avg_processing_seconds,
    
    (SELECT ROUND((COUNT(*) FILTER (WHERE error_message IS NULL)::float / COUNT(*) * 100), 2)
     FROM public.webhook_queue 
     WHERE processed = true AND processed_at > NOW() - INTERVAL '24 hours') as success_rate_24h,
    
    -- Oldest pending
    (SELECT MIN(created_at) FROM public.webhook_queue WHERE processed = false) as oldest_pending,
    
    -- System health
    CASE 
        WHEN (SELECT COUNT(*) FROM public.webhook_queue WHERE processed = false AND created_at < NOW() - INTERVAL '10 minutes') > 5 
        THEN 'WARNING: High stuck webhook count'
        WHEN (SELECT COUNT(*) FROM public.webhook_queue WHERE processed = false) > 50 
        THEN 'WARNING: High pending count'
        ELSE 'HEALTHY'
    END as system_status,
    
    NOW() as last_updated;

-- 10. Display final dashboard
SELECT 'WEBHOOK SYSTEM DASHBOARD' as info, * FROM public.webhook_dashboard;

-- 11. Helpful queries for troubleshooting

-- Check constraint status
SELECT 
    'CONSTRAINT STATUS' as info,
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint 
WHERE conrelid = 'public.webhook_queue'::regclass
AND conname LIKE '%operation%';

-- Check indexes
SELECT 
    'INDEX STATUS' as info,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'webhook_queue' 
AND schemaname = 'public';

-- Check for any data type issues
SELECT 
    'COLUMN INFO' as info,
    column_name,
    data_type,
    character_maximum_length,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Final summary messages
DO $$
BEGIN
    RAISE NOTICE '✅ Webhook queue monitoring and testing complete!';
    RAISE NOTICE '📊 Use SELECT * FROM public.webhook_dashboard; for real-time status';
    RAISE NOTICE '🔧 Use SELECT * FROM public.manual_webhook_recovery(); to recover stuck webhooks';
END $$;
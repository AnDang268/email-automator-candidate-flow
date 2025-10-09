-- Test Script for Enhanced Webhook Queue System
-- This script verifies the enhanced email automation functionality

-- 1. Setup: Create test data
DO $$
DECLARE
    test_candidate_id UUID;
    test_application_id UUID;
BEGIN
    -- Insert test candidate
    INSERT INTO public.candidates (id, full_name, email, phone, created_at)
    VALUES (
        gen_random_uuid(),
        'Test Candidate Webhook Queue',
        'test.webhook@example.com',
        '+84901234567',
        NOW()
    ) RETURNING id INTO test_candidate_id;

    -- Insert test application
    INSERT INTO public.applications (
        id, candidate_id, position, status, 
        department, created_at, email_status_sent
    ) VALUES (
        gen_random_uuid(),
        test_candidate_id,
        'Senior Developer Test',
        'PENDING',
        'IT Department',
        NOW(),
        '{}'::jsonb
    ) RETURNING id INTO test_application_id;

    RAISE NOTICE 'Created test candidate: % with application: %', test_candidate_id, test_application_id;
    
    -- Store IDs for later use
    PERFORM set_config('test.candidate_id', test_candidate_id::text, false);
    PERFORM set_config('test.application_id', test_application_id::text, false);
END $$;

-- 2. Test 1: Status change to INTERVIEW should create webhook queue entry
DO $$
DECLARE
    test_application_id UUID := current_setting('test.application_id')::UUID;
    webhook_count_before INT;
    webhook_count_after INT;
BEGIN
    -- Count webhooks before
    SELECT COUNT(*) INTO webhook_count_before
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    RAISE NOTICE 'Webhook count before INTERVIEW update: %', webhook_count_before;

    -- Update status to INTERVIEW
    UPDATE public.applications 
    SET 
        status = 'INTERVIEW',
        interview_date = (NOW() + interval '3 days')::timestamp,
        interviewer = 'Test Interviewer',
        interview_location = 'Test Office',
        updated_at = NOW()
    WHERE id = test_application_id;

    -- Count webhooks after
    SELECT COUNT(*) INTO webhook_count_after
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    RAISE NOTICE 'Webhook count after INTERVIEW update: %', webhook_count_after;

    -- Verify webhook was created
    IF webhook_count_after > webhook_count_before THEN
        RAISE NOTICE '✅ TEST 1 PASSED: Webhook queue entry created for INTERVIEW status';
    ELSE
        RAISE NOTICE '❌ TEST 1 FAILED: No webhook queue entry created for INTERVIEW status';
    END IF;
END $$;

-- 3. Test 2: Verify webhook payload contains correct data
DO $$
DECLARE
    test_application_id UUID := current_setting('test.application_id')::UUID;
    webhook_payload JSONB;
    template_code TEXT;
BEGIN
    -- Get latest webhook for this application
    SELECT payload INTO webhook_payload
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id
    ORDER BY created_at DESC
    LIMIT 1;

    template_code := webhook_payload->>'template_code';

    RAISE NOTICE 'Webhook payload template_code: %', template_code;
    RAISE NOTICE 'Webhook payload status: %', webhook_payload->>'status';
    RAISE NOTICE 'Webhook payload candidate_email: %', webhook_payload->>'candidate_email';

    -- Verify template code
    IF template_code = 'TEMPLATE_INTERVIEW_INVITATION' THEN
        RAISE NOTICE '✅ TEST 2 PASSED: Correct template code for INTERVIEW status';
    ELSE
        RAISE NOTICE '❌ TEST 2 FAILED: Incorrect template code. Expected: TEMPLATE_INTERVIEW_INVITATION, Got: %', template_code;
    END IF;
END $$;

-- 4. Test 3: Duplicate status change should NOT create another webhook
DO $$
DECLARE
    test_application_id UUID := current_setting('test.application_id')::UUID;
    webhook_count_before INT;
    webhook_count_after INT;
BEGIN
    -- Mark email as sent for INTERVIEW status
    UPDATE public.applications
    SET email_status_sent = email_status_sent || '{"INTERVIEW": true}'::jsonb
    WHERE id = test_application_id;

    -- Count webhooks before
    SELECT COUNT(*) INTO webhook_count_before
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    RAISE NOTICE 'Webhook count before duplicate INTERVIEW update: %', webhook_count_before;

    -- Try to update to INTERVIEW again (should not create new webhook)
    UPDATE public.applications 
    SET 
        interview_location = 'Updated Test Office',
        updated_at = NOW()
    WHERE id = test_application_id;

    -- Count webhooks after
    SELECT COUNT(*) INTO webhook_count_after
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    RAISE NOTICE 'Webhook count after duplicate INTERVIEW update: %', webhook_count_after;

    -- Verify no new webhook was created
    IF webhook_count_after = webhook_count_before THEN
        RAISE NOTICE '✅ TEST 3 PASSED: No duplicate webhook created for same status';
    ELSE
        RAISE NOTICE '❌ TEST 3 FAILED: Duplicate webhook created for same status';
    END IF;
END $$;

-- 5. Test 4: Status change to ACCEPT should create new webhook
DO $$
DECLARE
    test_application_id UUID := current_setting('test.application_id')::UUID;
    webhook_count_before INT;
    webhook_count_after INT;
    new_webhook_payload JSONB;
BEGIN
    -- Count webhooks before
    SELECT COUNT(*) INTO webhook_count_before
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    RAISE NOTICE 'Webhook count before ACCEPT update: %', webhook_count_before;

    -- Update status to ACCEPT
    UPDATE public.applications 
    SET 
        status = 'ACCEPT',
        salary_offer = 25000000,
        start_date = (NOW() + interval '2 weeks')::timestamp,
        updated_at = NOW()
    WHERE id = test_application_id;

    -- Count webhooks after
    SELECT COUNT(*) INTO webhook_count_after
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    RAISE NOTICE 'Webhook count after ACCEPT update: %', webhook_count_after;

    -- Get the new webhook payload
    SELECT payload INTO new_webhook_payload
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id
    AND payload->>'status' = 'ACCEPT'
    ORDER BY created_at DESC
    LIMIT 1;

    -- Verify new webhook was created with correct template
    IF webhook_count_after > webhook_count_before 
       AND new_webhook_payload->>'template_code' = 'TEMPLATE_JOB_OFFER' THEN
        RAISE NOTICE '✅ TEST 4 PASSED: New webhook created for ACCEPT status with correct template';
    ELSE
        RAISE NOTICE '❌ TEST 4 FAILED: Webhook not created or incorrect template for ACCEPT status';
    END IF;
END $$;

-- 6. Test 5: Status change to non-email status should NOT create webhook
DO $$
DECLARE
    test_application_id UUID := current_setting('test.application_id')::UUID;
    webhook_count_before INT;
    webhook_count_after INT;
BEGIN
    -- Count webhooks before
    SELECT COUNT(*) INTO webhook_count_before
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    RAISE NOTICE 'Webhook count before PENDING update: %', webhook_count_before;

    -- Update status back to PENDING (should not trigger email)
    UPDATE public.applications 
    SET 
        status = 'PENDING',
        updated_at = NOW()
    WHERE id = test_application_id;

    -- Count webhooks after
    SELECT COUNT(*) INTO webhook_count_after
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    RAISE NOTICE 'Webhook count after PENDING update: %', webhook_count_after;

    -- Verify no new webhook was created
    IF webhook_count_after = webhook_count_before THEN
        RAISE NOTICE '✅ TEST 5 PASSED: No webhook created for non-email status (PENDING)';
    ELSE
        RAISE NOTICE '❌ TEST 5 FAILED: Webhook created for non-email status';
    END IF;
END $$;

-- 7. Test 6: Verify email queue status view
DO $$
DECLARE
    test_application_id UUID := current_setting('test.application_id')::UUID;
    queue_status_count INT;
    status_record RECORD;
BEGIN
    -- Check email queue status view
    SELECT COUNT(*) INTO queue_status_count
    FROM public.v_email_queue_status
    WHERE application_id = test_application_id;

    RAISE NOTICE 'Email queue status view entries for test application: %', queue_status_count;

    -- Get details from view
    FOR status_record IN 
        SELECT webhook_id, email_status, template_code, target_status, 
               status_from, status_to, candidate_email
        FROM public.v_email_queue_status
        WHERE application_id = test_application_id
        ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'Queue Status - ID: %, Status: %, Template: %, Transition: % → %, Email: %',
            status_record.webhook_id, status_record.email_status, 
            status_record.template_code, status_record.status_from, 
            status_record.status_to, status_record.candidate_email;
    END LOOP;

    IF queue_status_count > 0 THEN
        RAISE NOTICE '✅ TEST 6 PASSED: Email queue status view working correctly';
    ELSE
        RAISE NOTICE '❌ TEST 6 FAILED: Email queue status view not showing data';
    END IF;
END $$;

-- 8. Summary and cleanup
DO $$
DECLARE
    test_candidate_id UUID := current_setting('test.candidate_id')::UUID;
    test_application_id UUID := current_setting('test.application_id')::UUID;
    webhook_count INT;
    email_status JSONB;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'ENHANCED WEBHOOK QUEUE SYSTEM TEST SUMMARY';
    RAISE NOTICE '==========================================';

    -- Final webhook count
    SELECT COUNT(*) INTO webhook_count
    FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;

    -- Final email status
    SELECT email_status_sent INTO email_status
    FROM public.applications
    WHERE id = test_application_id;

    RAISE NOTICE 'Total webhook queue entries created: %', webhook_count;
    RAISE NOTICE 'Final email_status_sent: %', email_status;

    -- Expected: 2 webhooks (INTERVIEW + ACCEPT), email_status should track INTERVIEW as sent
    IF webhook_count >= 2 THEN
        RAISE NOTICE '✅ OVERALL TEST RESULT: Enhanced webhook queue system working correctly!';
    ELSE
        RAISE NOTICE '❌ OVERALL TEST RESULT: Some issues detected in webhook queue system';
    END IF;

    RAISE NOTICE '==========================================';
    
    -- Cleanup test data
    DELETE FROM public.webhook_queue 
    WHERE operation = 'SEND_EMAIL' 
    AND (payload->>'application_id')::UUID = test_application_id;
    
    DELETE FROM public.applications WHERE id = test_application_id;
    DELETE FROM public.candidates WHERE id = test_candidate_id;
    
    RAISE NOTICE 'Test data cleaned up successfully';
END $$;
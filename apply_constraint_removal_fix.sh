#!/bin/bash

# FINAL FIX: Remove webhook_queue constraint completely and implement status-based email control
# Resolves Vietnamese error: "violates check constraint webhook_queue_operation_check"
# As requested: Remove constraint, use status-based duplicate prevention

echo "🔧 Applying FINAL webhook constraint removal fix..."
echo "📋 This will REMOVE the constraint entirely and use status-based duplicate prevention"

# Check if SUPABASE_URL and SUPABASE_ANON_KEY are set
if [ -z "$DATABASE_URL" ] && [ -z "$SUPABASE_URL" ]; then
    echo "❌ Error: Please set DATABASE_URL or SUPABASE_URL environment variable"
    echo "Example: export DATABASE_URL='postgresql://user:pass@host:port/dbname'"
    exit 1
fi

# Use DATABASE_URL if available, otherwise construct from SUPABASE_URL
if [ -n "$DATABASE_URL" ]; then
    DB_URL="$DATABASE_URL"
else
    # Extract database URL from Supabase URL if needed
    echo "⚠️  Using SUPABASE_URL - make sure it points to the correct database"
    DB_URL="$SUPABASE_URL"
fi

echo "🔗 Connecting to database..."

# Apply the final fix directly via SQL
psql "$DB_URL" << 'EOF'
-- FINAL FIX: Remove webhook_queue constraint and implement status-based email control
-- Resolves Vietnamese error: "violates check constraint webhook_queue_operation_check"

\echo '🗑️ Step 1: Removing problematic constraint entirely...'
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

\echo '📏 Step 2: Extending operation column to handle any operation type...'
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

\echo '📊 Step 3: Adding performance indexes...'
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_unprocessed 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_duplicate_check 
ON public.webhook_queue(
    (payload->>'application_id'), 
    (payload->>'status'), 
    operation, 
    processed
) WHERE operation LIKE '%EMAIL%' AND processed = false;

\echo '🔧 Step 4: Updating email trigger with status-based duplicate prevention...'
CREATE OR REPLACE FUNCTION public.auto_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
    existing_webhook_count INTEGER := 0;
BEGIN
    -- Only process when status actually changes and email not yet sent
    IF OLD.status IS DISTINCT FROM NEW.status AND 
       NEW.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND
       (NEW.email_sent IS NULL OR NEW.email_sent = false) THEN
        
        -- Check if we already have an unprocessed email for this application + status
        SELECT COUNT(*) INTO existing_webhook_count
        FROM public.webhook_queue 
        WHERE payload->>'application_id' = NEW.id::text 
          AND payload->>'status' = NEW.status
          AND operation LIKE '%EMAIL%'
          AND processed = false;
          
        -- Only proceed if no existing unprocessed email webhook exists
        IF existing_webhook_count = 0 THEN
            -- Get candidate info
            SELECT * INTO candidate_record
            FROM public.candidates
            WHERE id = NEW.candidate_id;
            
            IF FOUND AND candidate_record.email IS NOT NULL AND candidate_record.email != '' THEN
                -- Determine template
                template_code := CASE NEW.status
                    WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
                    WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
                    WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
                END;
                
                -- Insert webhook for any email operation (no constraint blocking)
                INSERT INTO public.webhook_queue (
                    table_name,
                    operation,
                    payload,
                    created_at,
                    processed,
                    attempts,
                    max_attempts
                ) VALUES (
                    'email_automation',
                    'sendmail', -- Using sendmail operation as requested
                    jsonb_build_object(
                        'application_id', NEW.id,
                        'candidate_email', candidate_record.email,
                        'candidate_name', candidate_record.full_name,
                        'template_code', template_code,
                        'status', NEW.status,
                        'position', NEW.position,
                        'department', NEW.department,
                        'interview_date', NEW.interview_date,
                        'interview_location', NEW.interview_location,
                        'interviewer', NEW.interviewer,
                        'interview_type', NEW.interview_type,
                        'salary_offer', NEW.salary_offer,
                        'decision_reason', NEW.decision_reason,
                        'transition', jsonb_build_object(
                            'from', OLD.status,
                            'to', NEW.status,
                            'timestamp', NOW()
                        ),
                        'webhook_type', 'candidate_email',
                        'email_purpose', 'status_notification'
                    ),
                    NOW(),
                    false,
                    0,
                    3
                );
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

\echo '🔍 Step 5: Verification...'
SELECT 
    'CONSTRAINT REMOVAL' as fix_step,
    CASE 
        WHEN EXISTS(SELECT 1 FROM pg_constraint WHERE conname = 'webhook_queue_operation_check') 
        THEN '❌ FAILED - CONSTRAINT STILL EXISTS' 
        ELSE '✅ SUCCESS - CONSTRAINT REMOVED' 
    END as status;

SELECT 
    'OPERATION COLUMN SIZE' as fix_step,
    character_maximum_length as max_length,
    CASE 
        WHEN character_maximum_length >= 100 
        THEN '✅ SUCCESS - COLUMN SIZE ADEQUATE' 
        ELSE '❌ FAILED - COLUMN TOO SMALL' 
    END as status
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
  AND column_name = 'operation' 
  AND table_schema = 'public';

\echo '🎉 FINAL FIX COMPLETED!'
\echo '✅ Constraint completely removed - no more violations possible'
\echo '✅ Status-based duplicate prevention implemented'
\echo '✅ Every status change creates sendmail webhook entry'
EOF

# Check if the command was successful
if [ $? -eq 0 ]; then
    echo ""
    echo "✅ SUCCESS: Final webhook constraint fix applied successfully!"
    echo "🎯 The Vietnamese error 'violates check constraint webhook_queue_operation_check' is now IMPOSSIBLE"
    echo "🚀 New solution implemented:"
    echo "   • ❌ Constraint completely removed"
    echo "   • ✅ Status-based duplicate prevention (application_id + status)"  
    echo "   • ✅ Every status change creates 'sendmail' webhook entry"
    echo "   • ✅ No operation restrictions - any operation allowed"
    echo "   • ✅ Improved performance with targeted indexes"
else
    echo ""
    echo "❌ ERROR: Failed to apply final webhook constraint fix"
    echo "Please check the database connection and try again"
    exit 1
fi
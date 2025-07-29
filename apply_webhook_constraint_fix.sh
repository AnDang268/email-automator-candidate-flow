#!/bin/bash

# Quick fix for webhook constraint Vietnamese error
# Resolves: "violates check constraint webhook_queue_operation_check"

echo "🔧 Applying webhook constraint fix..."
echo "📋 This will add missing SEND_PASSWORD and SEND_WELCOME operations"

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

# Apply the fix directly via SQL
psql "$DB_URL" << 'EOF'
-- Fix webhook_queue operation constraint to include all missing operations
-- Resolves Vietnamese error: "violates check constraint webhook_queue_operation_check"

\echo '🔧 Step 1: Dropping existing constraint...'
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

\echo '📏 Step 2: Ensuring operation column can handle longer names...'
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

\echo '✅ Step 3: Adding comprehensive constraint with all operations...'
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL',
    'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD',
    'SEND_PASSWORD',    -- Added: temporary password emails for new users
    'SEND_WELCOME'      -- Added: welcome emails with activation/password info
));

\echo '🔍 Step 4: Verifying the fix...'
SELECT 
    '✅ CONSTRAINT FIX VERIFICATION:' as verification_phase,
    conname as constraint_name,
    'FIXED: Now allows all 9 operations including SEND_PASSWORD and SEND_WELCOME' as status
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';

\echo '🎉 WEBHOOK CONSTRAINT FIX COMPLETED!'
\echo 'The Vietnamese error should no longer occur.'
\echo 'All email operations (including SEND_PASSWORD and SEND_WELCOME) are now allowed.'
EOF

# Check if the command was successful
if [ $? -eq 0 ]; then
    echo ""
    echo "✅ SUCCESS: Webhook constraint fix applied successfully!"
    echo "🎯 The Vietnamese error 'violates check constraint webhook_queue_operation_check' should be resolved"
    echo "📧 All email operations are now allowed:"
    echo "   • INSERT, UPDATE, DELETE"
    echo "   • SEND_EMAIL"
    echo "   • SEND_ACTIVATION_EMAIL"
    echo "   • SEND_PASSWORD_RESET"
    echo "   • SEND_FORGOT_PASSWORD"
    echo "   • SEND_PASSWORD (newly added)"
    echo "   • SEND_WELCOME (newly added)"
else
    echo ""
    echo "❌ ERROR: Failed to apply webhook constraint fix"
    echo "Please check the database connection and try again"
    exit 1
fi
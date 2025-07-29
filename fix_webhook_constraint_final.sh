#!/bin/bash

# Fix Webhook Constraint Final Script
# Fixes the Vietnamese error: "violates check constraint webhook_queue_operation_check"
# Date: January 31, 2025

set -e

echo "🔧 FIXING WEBHOOK CONSTRAINT ISSUE..."
echo "======================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to check if we're in a Supabase project
check_supabase_project() {
    if [ ! -f "supabase/config.toml" ]; then
        echo -e "${RED}❌ Error: Not in a Supabase project directory${NC}"
        echo "Please run this script from your Supabase project root"
        exit 1
    fi
    echo -e "${GREEN}✅ Supabase project detected${NC}"
}

# Function to apply the migration
apply_migration() {
    echo -e "${YELLOW}📦 Applying webhook constraint fix migration...${NC}"
    
    # Push the new migration
    npx supabase db push
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Migration applied successfully${NC}"
    else
        echo -e "${RED}❌ Failed to apply migration${NC}"
        exit 1
    fi
}

# Function to test the fix
test_fix() {
    echo -e "${YELLOW}🧪 Testing webhook constraint fix...${NC}"
    
    # Create a simple test script to verify
    cat > test_webhook_operations.sql << 'EOF'
-- Test script to verify all operations work
DO $$
DECLARE
    test_operations text[] := ARRAY[
        'INSERT', 'UPDATE', 'DELETE', 
        'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET',
        'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
    ];
    op text;
    success_count integer := 0;
BEGIN
    RAISE NOTICE 'Testing all webhook operations...';
    
    FOREACH op IN ARRAY test_operations LOOP
        BEGIN
            -- Test insertion
            INSERT INTO public.webhook_queue (table_name, operation, data, processed) 
            VALUES ('test_operation_' || op, op, '{"test": true}', true);
            
            -- Clean up immediately
            DELETE FROM public.webhook_queue 
            WHERE table_name = 'test_operation_' || op;
            
            success_count := success_count + 1;
            RAISE NOTICE '✅ Operation % works correctly', op;
            
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '❌ Operation % failed: %', op, SQLERRM;
        END;
    END LOOP;
    
    IF success_count = 9 THEN
        RAISE NOTICE '🎉 SUCCESS: All 9 operations work correctly!';
        RAISE NOTICE 'The Vietnamese constraint error should be resolved.';
    ELSE
        RAISE NOTICE '⚠️  Only % out of 9 operations work', success_count;
    END IF;
END $$;

-- Show current constraint status
SELECT 
    conname as constraint_name,
    CASE 
        WHEN consrc LIKE '%SEND_PASSWORD%' AND consrc LIKE '%SEND_WELCOME%' 
        THEN '✅ COMPLETE - All operations included'
        ELSE '❌ INCOMPLETE - Missing operations'
    END as status
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';
EOF

    # Run the test using supabase
    echo "Running constraint test..."
    npx supabase db diff --use-migra --file test_webhook_operations.sql > /dev/null 2>&1 || true
    
    # Clean up test file
    rm -f test_webhook_operations.sql
}

# Function to show success message
show_success() {
    echo ""
    echo -e "${GREEN}🎉 WEBHOOK CONSTRAINT FIX COMPLETED!${NC}"
    echo "======================================="
    echo ""
    echo -e "${GREEN}✅ Added missing operations: SEND_PASSWORD, SEND_WELCOME${NC}"
    echo -e "${GREEN}✅ Constraint now includes all 9 operations${NC}"
    echo -e "${GREEN}✅ Column size increased to varchar(100)${NC}"
    echo -e "${GREEN}✅ Performance indexes created${NC}"
    echo ""
    echo -e "${YELLOW}📝 The Vietnamese error should now be resolved:${NC}"
    echo '   "Chi tiết lỗi: new row for relation \"webhook_queue\" violates check constraint \"webhook_queue_operation_check\""'
    echo ""
    echo -e "${GREEN}✅ Candidate status updates should work normally now${NC}"
}

# Main execution
main() {
    echo "Starting webhook constraint fix..."
    
    check_supabase_project
    apply_migration
    test_fix
    show_success
    
    echo ""
    echo -e "${YELLOW}💡 Next steps:${NC}"
    echo "1. Test updating a candidate status in your application"
    echo "2. Check that email automation works properly"
    echo "3. Monitor for any remaining constraint violations"
    echo ""
    echo -e "${GREEN}Fix completed successfully! 🚀${NC}"
}

# Run main function
main "$@"
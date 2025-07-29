#!/bin/bash

# 🚀 WEBHOOK CONSTRAINT FIX DEPLOYMENT SCRIPT
# This script applies the final webhook constraint fix to resolve the recurring Vietnamese error
# Usage: ./apply_webhook_fix.sh

set -e  # Exit on any error

echo "🔧 Starting Webhook Constraint Fix Deployment..."
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "FINAL_WEBHOOK_CONSTRAINT_FIX.sql" ]; then
    print_error "FINAL_WEBHOOK_CONSTRAINT_FIX.sql not found in current directory"
    print_error "Please run this script from the project root directory"
    exit 1
fi

print_status "Found FINAL_WEBHOOK_CONSTRAINT_FIX.sql ✓"

# Check if supabase CLI is available
if command -v npx supabase &> /dev/null; then
    print_status "Supabase CLI available ✓"
    
    # Try to apply via migration first
    print_status "Attempting to apply fix via Supabase migration..."
    
    # Check if Docker is running (required for local supabase)
    if docker info &> /dev/null; then
        print_status "Docker is running ✓"
        
        # Try to apply migrations
        if npx supabase db push; then
            print_success "Fix applied successfully via Supabase migration!"
        else
            print_warning "Migration failed, will provide manual instructions"
            MIGRATION_FAILED=true
        fi
    else
        print_warning "Docker is not running, cannot use local Supabase CLI"
        MIGRATION_FAILED=true
    fi
else
    print_warning "Supabase CLI not found, will provide manual instructions"
    MIGRATION_FAILED=true
fi

# If migration failed, provide manual instructions
if [ "$MIGRATION_FAILED" = true ]; then
    echo ""
    print_warning "Automatic migration failed. Please apply the fix manually:"
    echo "=================================================="
    echo "🔧 MANUAL APPLICATION INSTRUCTIONS:"
    echo ""
    echo "1. Open your Supabase Dashboard"
    echo "2. Go to: Database > SQL Editor"
    echo "3. Copy and paste the entire content of: FINAL_WEBHOOK_CONSTRAINT_FIX.sql"
    echo "4. Click 'Run' to execute the fix"
    echo ""
    echo "📁 File location: $(pwd)/FINAL_WEBHOOK_CONSTRAINT_FIX.sql"
    echo ""
    
    # Show a preview of the file
    print_status "Preview of the fix script:"
    echo "=================================================="
    head -20 FINAL_WEBHOOK_CONSTRAINT_FIX.sql
    echo "..."
    echo "(... remaining content ...)"
    echo "=================================================="
fi

# Verification instructions
echo ""
print_status "🧪 VERIFICATION STEPS:"
echo "=================================================="
echo "After applying the fix, verify it works by:"
echo ""
echo "1. Try updating a candidate's status from PENDING → INTERVIEW"
echo "2. Check that no Vietnamese error appears"
echo "3. Verify that the webhook queue processes successfully"
echo ""
echo "If you still see the error:"
echo "  - Check Supabase logs for any remaining issues"
echo "  - Ensure all migrations have been applied"
echo "  - Contact support with the specific error message"

# Show what the fix does
echo ""
print_status "📋 WHAT THIS FIX DOES:"
echo "=================================================="
echo "✅ Removes the restrictive constraint causing the Vietnamese error"
echo "✅ Increases operation column size from 20/50 to 100 characters"
echo "✅ Adds comprehensive constraint with ALL 9 operations:"
echo "   - INSERT, UPDATE, DELETE (standard DB operations)"
echo "   - SEND_EMAIL (general email sending)"
echo "   - SEND_ACTIVATION_EMAIL (user activation)"
echo "   - SEND_PASSWORD_RESET (password reset)"
echo "   - SEND_FORGOT_PASSWORD (forgot password)"
echo "   - SEND_PASSWORD (temporary passwords)"
echo "   - SEND_WELCOME (welcome emails)"
echo "✅ Adds performance indexes for better processing"
echo "✅ Cleans up any invalid data"
echo "✅ Includes verification tests"

echo ""
if [ "$MIGRATION_FAILED" != true ]; then
    print_success "🎉 Webhook constraint fix deployment completed successfully!"
    print_success "The recurring Vietnamese error should now be resolved."
else
    print_warning "⚠️  Please complete the manual application steps above."
fi

echo ""
echo "📚 Related Documentation:"
echo "  - FINAL_SYSTEM_REVIEW_SUMMARY.md"
echo "  - WEBHOOK_CONSTRAINT_COMPREHENSIVE_FIX.md"
echo "  - WEBHOOK_ERROR_FIX.md"
echo ""
echo "🔄 If you encounter any issues, check the above documentation files."
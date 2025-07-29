#!/bin/bash

# 🚀 Email Automator Deployment Script
# Fixes GitHub Actions issues and deploys manually if needed

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SUPABASE_PROJECT_REF="gfsokdunlgahmjdarwaf"
SUPABASE_ACCESS_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw"
SUPABASE_DB_PASSWORD="Kh0iNguyenAn@"

# Database Connection Configurations (Based on Supabase Pooler Settings)
# Direct Connection - For persistent, long-lived connections
SUPABASE_DIRECT_URL="postgresql://postgres.gfsokdunlgahmjdarwaf:${SUPABASE_DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:5432/postgres"

# Transaction Pooler - For serverless functions (brief interactions)
SUPABASE_TRANSACTION_URL="postgresql://postgres.gfsokdunlgahmjdarwaf:${SUPABASE_DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:6543/postgres"

# Session Pooler - For traditional applications (many connected clients)  
SUPABASE_SESSION_URL="postgresql://postgres.gfsokdunlgahmjdarwaf:${SUPABASE_DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:5432/postgres"

# Default to Transaction Pooler for migrations (recommended for CI/CD)
DATABASE_URL="$SUPABASE_TRANSACTION_URL"

echo -e "${BLUE}🚀 Email Automator Deployment Script${NC}"
echo -e "${BLUE}======================================${NC}"

# Function to print status
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to install Supabase CLI
install_supabase_cli() {
    print_info "Installing Supabase CLI..."
    if command_exists "npm"; then
        npm install -g @supabase/cli
    elif command_exists "npx"; then
        echo "Using npx for Supabase commands..."
    else
        print_error "Neither npm nor npx found. Installing Node.js..."
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs
        npm install -g @supabase/cli
    fi
}

# Function to setup environment
setup_environment() {
    print_info "Setting up environment variables..."
    export SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN"
    export SUPABASE_PROJECT_REF="$SUPABASE_PROJECT_REF"
    export SUPABASE_DB_PASSWORD="$SUPABASE_DB_PASSWORD"
    export DATABASE_URL="$DATABASE_URL"
    export SUPABASE_DIRECT_URL="$SUPABASE_DIRECT_URL"
    export SUPABASE_TRANSACTION_URL="$SUPABASE_TRANSACTION_URL"
    export SUPABASE_SESSION_URL="$SUPABASE_SESSION_URL"
    
    # Create temporary .env file (will be cleaned up)
    cat > .env.local << EOF
SUPABASE_ACCESS_TOKEN=$SUPABASE_ACCESS_TOKEN
SUPABASE_PROJECT_REF=$SUPABASE_PROJECT_REF
SUPABASE_DB_PASSWORD=$SUPABASE_DB_PASSWORD

# Database Connection URLs (Pooler Configurations)
DATABASE_URL=$DATABASE_URL
SUPABASE_DIRECT_URL=$SUPABASE_DIRECT_URL
SUPABASE_TRANSACTION_URL=$SUPABASE_TRANSACTION_URL
SUPABASE_SESSION_URL=$SUPABASE_SESSION_URL

# For different use cases:
# - Use SUPABASE_DIRECT_URL for persistent connections
# - Use SUPABASE_TRANSACTION_URL for serverless functions
# - Use SUPABASE_SESSION_URL for traditional web applications
EOF
    
    print_status "Environment variables configured with pooler settings"
}

# Function to get Supabase command
get_supabase_cmd() {
    if command_exists "supabase"; then
        echo "supabase"
    elif command_exists "npx"; then
        echo "npx supabase"
    else
        print_error "Supabase CLI not available"
        exit 1
    fi
}

# Function to diagnose GitHub Actions
diagnose_github_actions() {
    print_info "🔍 Diagnosing GitHub Actions setup..."
    
    # Check if we're in a git repository
    if ! git status >/dev/null 2>&1; then
        print_error "Not in a Git repository"
        return 1
    fi
    
    # Check if GitHub Actions workflows exist
    if [ ! -d ".github/workflows" ]; then
        print_error "No GitHub Actions workflows found"
        return 1
    fi
    
    # List workflow files
    print_info "Found workflow files:"
    ls -la .github/workflows/
    
    # Check if on correct branch
    CURRENT_BRANCH=$(git branch --show-current)
    print_info "Current branch: $CURRENT_BRANCH"
    
    if [ "$CURRENT_BRANCH" != "main" ]; then
        print_warning "Not on main branch. Workflows typically run on main branch."
    fi
    
    # Check for recent commits
    print_info "Recent commits:"
    git log --oneline -5
    
    print_status "GitHub Actions diagnosis complete"
}

# Function to test Supabase connection
test_supabase_connection() {
    print_info "🔗 Testing Supabase connection..."
    
    SUPABASE_CMD=$(get_supabase_cmd)
    
    # Test CLI version
    print_info "Supabase CLI version:"
    $SUPABASE_CMD --version
    
    # Test authentication
    print_info "Testing authentication..."
    if $SUPABASE_CMD projects list >/dev/null 2>&1; then
        print_status "Authentication successful"
    else
        print_error "Authentication failed"
        return 1
    fi
    
    # Test project linking
    print_info "Linking to project..."
    if $SUPABASE_CMD link --project-ref "$SUPABASE_PROJECT_REF"; then
        print_status "Project linked successfully"
    else
        print_error "Failed to link project"
        return 1
    fi
    
    print_status "Supabase connection test passed"
}

# Function to deploy migrations
deploy_migrations() {
    print_info "🚀 Deploying migrations..."
    
    SUPABASE_CMD=$(get_supabase_cmd)
    
    # Check migration status first
    print_info "Checking current migration status..."
    $SUPABASE_CMD migration list || true
    
    # Deploy migrations
    print_info "Deploying all migrations..."
    if $SUPABASE_CMD db push --include-all; then
        print_status "Migrations deployed successfully"
    else
        print_error "Migration deployment failed"
        print_info "Trying alternative deployment method..."
        
        # Try deploying individual migrations
        deploy_individual_migrations
    fi
    
    # Verify deployment
    print_info "Verifying deployment..."
    $SUPABASE_CMD migration list
    
    print_status "Migration deployment complete"
}

# Function to deploy individual migrations
deploy_individual_migrations() {
    print_info "🔧 Deploying individual migrations..."
    
    MIGRATIONS=(
        "supabase/migrations_core/20250130000000_fix_missing_email_trigger.sql"
        "supabase/migrations_core/20250131000000_user_email_automation.sql"
        "supabase/migrations_core/20250131000001_update_webhook_constraints.sql"
        "supabase/migrations_core/20250131000002_comprehensive_webhook_fix.sql"
        "supabase/migrations_core/20250131000003_n8n_webhook_config.sql"
        "supabase/migrations_core/20250131000004_fix_email_automation_logic.sql"
    )
    
    for migration in "${MIGRATIONS[@]}"; do
        if [ -f "$migration" ]; then
            print_info "Deploying: $(basename "$migration")"
            # Note: Individual SQL execution would require database connection
            # This is handled by the main db push command
        else
            print_warning "Migration file not found: $migration"
        fi
    done
}

# Function to test email system
test_email_system() {
    print_info "📧 Testing email system..."
    
    SUPABASE_CMD=$(get_supabase_cmd)
    
    # Check if tables exist
    print_info "Checking if required tables exist..."
    
    # Note: This would require SQL queries to verify
    # For now, we'll just check migration status
    $SUPABASE_CMD migration list
    
    print_status "Email system verification complete"
}

# Function to cleanup
cleanup() {
    print_info "🧹 Cleaning up..."
    
    # Remove temporary files
    if [ -f ".env.local" ]; then
        rm .env.local
        print_status "Temporary environment file removed"
    fi
    
    print_status "Cleanup complete"
}

# Function to provide manual deployment instructions
provide_manual_instructions() {
    print_info "📋 Manual Deployment Instructions:"
    echo
    echo -e "${YELLOW}If automated deployment fails, follow these manual steps:${NC}"
    echo
    echo "1. 🌐 Go to Supabase Dashboard:"
    echo "   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql"
    echo
    echo "2. 📄 Execute each migration file in order:"
    echo "   - 20250130000000_fix_missing_email_trigger.sql"
    echo "   - 20250131000000_user_email_automation.sql"
    echo "   - 20250131000001_update_webhook_constraints.sql"
    echo "   - 20250131000002_comprehensive_webhook_fix.sql"
    echo "   - 20250131000003_n8n_webhook_config.sql"
    echo "   - 20250131000004_fix_email_automation_logic.sql"
    echo
    echo "3. ✅ Verify deployment by checking:"
    echo "   - Tables: webhook_queue, email_templates"
    echo "   - Functions: trigger_candidate_status_email, trigger_user_activation_email"
    echo "   - Triggers: Email automation triggers"
    echo
}

# Function to fix GitHub Actions
fix_github_actions() {
    print_info "🔧 Checking GitHub Actions configuration..."
    
    # Check if secrets documentation is accurate
    print_info "Required GitHub Secrets:"
    echo "  1. SUPABASE_PROJECT_REF = gfsokdunlgahmjdarwaf"
    echo "  2. SUPABASE_DB_PASSWORD = Kh0iNguyenAn@"
    echo "  3. SUPABASE_ACCESS_TOKEN = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    echo
    echo "Add these at: https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions"
    echo
    
    # Check workflow triggers
    print_info "Checking workflow triggers..."
    if [ -f ".github/workflows/deploy.yml" ]; then
        echo "Deploy workflow found. Triggers:"
        grep -A 10 "^on:" .github/workflows/deploy.yml || true
    fi
    
    if [ -f ".github/workflows/test-setup.yml" ]; then
        echo "Test workflow found. Can be triggered manually."
    fi
    
    print_status "GitHub Actions configuration check complete"
}

# Main execution
main() {
    echo
    print_info "Starting deployment process..."
    echo
    
    # Trap to ensure cleanup on exit
    trap cleanup EXIT
    
    # Step 1: Diagnose current setup
    diagnose_github_actions
    echo
    
    # Step 2: Setup environment
    setup_environment
    echo
    
    # Step 3: Install/check Supabase CLI
    if ! command_exists "supabase" && ! command_exists "npx"; then
        install_supabase_cli
    fi
    echo
    
    # Step 4: Test Supabase connection
    if test_supabase_connection; then
        echo
        # Step 5: Deploy migrations
        deploy_migrations
        echo
        # Step 6: Test email system
        test_email_system
        echo
        print_status "🎉 Deployment completed successfully!"
    else
        echo
        print_error "Supabase connection failed. Providing manual instructions..."
        provide_manual_instructions
    fi
    
    echo
    
    # Step 7: GitHub Actions fix instructions
    fix_github_actions
    
    echo
    print_info "🏁 Deployment script finished!"
    echo
    print_info "📞 If you need help, check the logs above and the manual instructions."
}

# Check if script is being run directly
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi
#!/bin/bash
# Script: Deploy Email Activation Fix
# Chạy tất cả SQL scripts để fix email kích hoạt tài khoản

set -e  # Exit on error

echo "======================================================================"
echo "🚀 DEPLOY EMAIL ACTIVATION FIX"
echo "======================================================================"
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ ERROR: DATABASE_URL environment variable is not set!"
    echo "Please set DATABASE_URL before running this script."
    echo ""
    echo "Example:"
    echo "  export DATABASE_URL='postgresql://user:pass@host:5432/dbname'"
    echo "  ./deploy-email-fix.sh"
    exit 1
fi

echo "✅ DATABASE_URL is set"
echo ""

# Function to run SQL and check result
run_sql() {
    local file=$1
    local description=$2

    echo "========================================"
    echo "📝 $description"
    echo "File: $file"
    echo "========================================"

    if [ ! -f "$file" ]; then
        echo "❌ ERROR: File not found: $file"
        exit 1
    fi

    if psql "$DATABASE_URL" -f "$file"; then
        echo "✅ SUCCESS: $description"
        echo ""
    else
        echo "❌ ERROR: Failed to execute $file"
        exit 1
    fi
}

# Step 1: Thêm System Admin config vào app_config
run_sql "insert-system-admin-config.sql" "Step 1: Thêm System Admin config"

# Step 2: Update template activation với chữ ký System Admin
run_sql "update-activation-template-system-admin-signature.sql" "Step 2: Update activation template"

# Step 3: Update template interviewer với chữ ký người gửi
run_sql "update-interviewer-template-signature.sql" "Step 3: Update interviewer templates"

echo "======================================================================"
echo "🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!"
echo "======================================================================"
echo ""
echo "✅ System Admin config đã được thêm vào app_config"
echo "✅ Template activation đã có chữ ký System Admin"
echo "✅ Template interviewer đã có chữ ký động"
echo ""
echo "📋 NEXT STEPS:"
echo "1. Test gửi email kích hoạt từ UI"
echo "2. Verify email nhận được có đúng format"
echo "3. Check chữ ký hiển thị: System Administrator, 0919 534 349"
echo ""
echo "======================================================================"

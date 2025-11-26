#!/bin/bash

# Script to run permission migrations
# Fixes:
# 1. Personal permissions dialog issue
# 2. "Email đã đặt lịch" tab not showing

echo "==============================================="
echo "Running Permission Migrations"
echo "==============================================="
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
  echo "⚠️  DATABASE_URL is not set"
  echo "Please set DATABASE_URL environment variable or run with:"
  echo ""
  echo "  export DATABASE_URL='your_database_url'"
  echo "  bash run-permissions-migration.sh"
  echo ""
  exit 1
fi

echo "✅ DATABASE_URL is set"
echo ""

# Migration 1: Fix get_all_permissions_list function
echo "==============================================="
echo "Migration 1: Personal Permissions Fix"
echo "==============================================="
echo ""
echo "🔄 Running: 20251125000001_fix_get_all_permissions_list.sql"
psql "$DATABASE_URL" -f supabase/migrations/20251125000001_fix_get_all_permissions_list.sql

if [ $? -ne 0 ]; then
  echo ""
  echo "❌ Migration 1 failed!"
  echo "Please check the error above"
  exit 1
fi

echo ""
echo "✅ Migration 1 completed!"
echo ""

# Migration 2: Ensure email_automation permissions
echo "==============================================="
echo "Migration 2: Email Automation Permissions"
echo "==============================================="
echo ""
echo "🔄 Running: 20251126000000_ensure_email_automation_permissions.sql"
psql "$DATABASE_URL" -f supabase/migrations/20251126000000_ensure_email_automation_permissions.sql

if [ $? -ne 0 ]; then
  echo ""
  echo "❌ Migration 2 failed!"
  echo "Please check the error above"
  exit 1
fi

echo ""
echo "✅ Migration 2 completed!"
echo ""

# Verification
echo "==============================================="
echo "Verification"
echo "==============================================="
echo ""
echo "Testing get_all_permissions_list() function:"
psql "$DATABASE_URL" -c "SELECT COUNT(*) as permission_count FROM get_all_permissions_list();"

echo ""
echo "Checking email_automation permissions for super_admin:"
psql "$DATABASE_URL" -c "
SELECT COUNT(*) as granted_count
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.code LIKE 'email_automation%'
AND rp.granted = true;
"

echo ""
echo "==============================================="
echo "✅ All Migrations Complete!"
echo "==============================================="
echo ""
echo "Next steps:"
echo "1. Refresh your browser (Ctrl + F5)"
echo "2. Go to User Management → Test personal permissions"
echo "3. Go to Dashboard → Check 'Email đã đặt lịch' tab"
echo ""

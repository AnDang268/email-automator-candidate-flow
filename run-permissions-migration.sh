#!/bin/bash

# Script to run permission migrations
# Fixes:
# 1. Personal permissions dialog issue
# 2. "Email đã đặt lịch" tab not showing
# 3. Missing modules in permission management UI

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

# Migration 1: Fix ALL module permissions (CRITICAL - must run first!)
echo "==============================================="
echo "Migration 1: Create ALL Module Permissions"
echo "==============================================="
echo ""
echo "🔄 Running: 20251125000006_fix_all_module_permissions.sql"
echo "This creates 20 modules: users, candidates, applications, email_templates,"
echo "email_logs, email_automation, reports, talent_pool, system, network,"
echo "contracts, assets, analytics, calendar, user_resources, evaluation,"
echo "routing_templates, master_data, migrations, system_debug"
echo ""
psql "$DATABASE_URL" -f supabase/migrations/20251125000006_fix_all_module_permissions.sql

if [ $? -ne 0 ]; then
  echo ""
  echo "❌ Migration 1 failed!"
  echo "Please check the error above"
  exit 1
fi

echo ""
echo "✅ Migration 1 completed!"
echo ""

# Migration 2: Fix get_all_permissions_list function
echo "==============================================="
echo "Migration 2: Personal Permissions Fix"
echo "==============================================="
echo ""
echo "🔄 Running: 20251125000001_fix_get_all_permissions_list.sql"
psql "$DATABASE_URL" -f supabase/migrations/20251125000001_fix_get_all_permissions_list.sql

if [ $? -ne 0 ]; then
  echo ""
  echo "❌ Migration 2 failed!"
  echo "Please check the error above"
  exit 1
fi

echo ""
echo "✅ Migration 2 completed!"
echo ""

# Migration 3: Ensure email_automation permissions
echo "==============================================="
echo "Migration 3: Email Automation Permissions"
echo "==============================================="
echo ""
echo "🔄 Running: 20251126000000_ensure_email_automation_permissions.sql"
psql "$DATABASE_URL" -f supabase/migrations/20251126000000_ensure_email_automation_permissions.sql

if [ $? -ne 0 ]; then
  echo ""
  echo "❌ Migration 3 failed!"
  echo "Please check the error above"
  exit 1
fi

echo ""
echo "✅ Migration 3 completed!"
echo ""

# Verification
echo "==============================================="
echo "Verification"
echo "==============================================="
echo ""

echo "1. Checking module permissions (level 0):"
psql "$DATABASE_URL" -c "
SELECT COUNT(*) as module_count,
       string_agg(code, ', ' ORDER BY code) as modules
FROM permissions
WHERE level = 0 AND is_active = true;
"

echo ""
echo "2. Testing get_all_permissions_list() function:"
psql "$DATABASE_URL" -c "SELECT COUNT(*) as permission_count FROM get_all_permissions_list();"

echo ""
echo "3. Checking email_automation permissions for super_admin:"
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
echo "4. Checking get_permission_structure() function:"
psql "$DATABASE_URL" -c "
SELECT jsonb_object_keys(get_permission_structure()) as module
ORDER BY 1
LIMIT 20;
"

echo ""
echo "==============================================="
echo "Migration 4: Fix RPC Function Transformation"
echo "==============================================="
echo ""
echo "🔄 Running: 20251127000000_fix_get_user_permissions_transform.sql"
echo "This fixes RPC to transform FLAT→NESTED structure"
echo "Example: analytics_view → analytics.view"
echo ""
psql "$DATABASE_URL" -f supabase/migrations/20251127000000_fix_get_user_permissions_transform.sql

if [ $? -ne 0 ]; then
    echo "❌ Migration 4 failed!"
    echo "This fixes the RPC function that transforms permissions for frontend"
    exit 1
fi

echo "✅ Migration 4 complete!"

echo ""
echo "==============================================="
echo "✅ All Migrations Complete!"
echo "==============================================="
echo ""
echo "Expected results:"
echo "- Module count: 20 modules minimum"
echo "- Modules should include: users, candidates, applications,"
echo "  email_templates, email_logs, email_automation, reports, talent_pool,"
echo "  system, network, contracts, assets, analytics, calendar,"
echo "  user_resources, evaluation, routing_templates, master_data, etc."
echo "- Permission count: 100+ permissions"
echo "- Email automation granted: 7 permissions"
echo ""
echo "Next steps:"
echo "1. Refresh your browser (Ctrl + F5)"
echo "2. Go to Permission Management (Quản lý phân quyền)"
echo "3. Should see ALL 20 modules, not just 2!"
echo "4. Go to User Management → Test personal permissions dialog"
echo "5. Go to Dashboard → Check 'Email đã đặt lịch' tab"
echo "6. Check Super Admin sidebar → All menu items should be visible"
echo ""

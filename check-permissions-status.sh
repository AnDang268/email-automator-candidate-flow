#!/bin/bash

# Script to check current permission status in database
# Helps diagnose permission issues

echo "==============================================="
echo "🔍 Checking Permission System Status"
echo "==============================================="
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
  echo "⚠️  DATABASE_URL is not set"
  echo "Please set DATABASE_URL environment variable:"
  echo "  export DATABASE_URL='your_database_url'"
  exit 1
fi

echo "✅ DATABASE_URL is set"
echo ""

# 1. Check module permissions (level 0)
echo "==============================================="
echo "1. Checking Module Permissions (Level 0)"
echo "==============================================="
psql "$DATABASE_URL" -c "
SELECT
    COUNT(*) as total_modules,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_modules,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_modules
FROM permissions
WHERE level = 0;
"

echo ""
echo "List of all modules:"
psql "$DATABASE_URL" -c "
SELECT code, name, is_active, level
FROM permissions
WHERE level = 0
ORDER BY code;
"

# 2. Check if RPC functions exist
echo ""
echo "==============================================="
echo "2. Checking RPC Functions"
echo "==============================================="
psql "$DATABASE_URL" -c "
SELECT
    proname as function_name,
    pg_catalog.pg_get_function_result(oid) as return_type
FROM pg_proc
WHERE proname IN ('get_permission_structure', 'get_all_permissions_list', 'get_role_permissions_relational')
ORDER BY proname;
"

# 3. Test get_permission_structure()
echo ""
echo "==============================================="
echo "3. Testing get_permission_structure()"
echo "==============================================="
echo "Modules returned by get_permission_structure():"
psql "$DATABASE_URL" -c "
SELECT jsonb_object_keys(get_permission_structure()) as module
ORDER BY 1;
"

# 4. Check permission counts by level
echo ""
echo "==============================================="
echo "4. Permission Counts by Level"
echo "==============================================="
psql "$DATABASE_URL" -c "
SELECT
    level,
    COUNT(*) as count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active,
    string_agg(DISTINCT module, ', ' ORDER BY module) as modules
FROM permissions
GROUP BY level
ORDER BY level;
"

# 5. Check granular permissions (candidates, applications, etc.)
echo ""
echo "==============================================="
echo "5. Checking Granular Permission Modules"
echo "==============================================="
echo "Modules with granular permissions (level >= 2):"
psql "$DATABASE_URL" -c "
SELECT DISTINCT
    module,
    COUNT(*) as permission_count,
    COUNT(CASE WHEN level = 2 THEN 1 END) as level_2,
    COUNT(CASE WHEN level = 3 THEN 1 END) as level_3
FROM permissions
WHERE level >= 2
GROUP BY module
ORDER BY module;
"

# 6. Check super_admin permissions
echo ""
echo "==============================================="
echo "6. Super Admin Permission Grants"
echo "==============================================="
psql "$DATABASE_URL" -c "
SELECT
    COUNT(*) as total_granted_permissions
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND rp.granted = true;
"

echo ""
echo "Permissions by module for super_admin:"
psql "$DATABASE_URL" -c "
SELECT
    p.module,
    COUNT(*) as granted_count
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND rp.granted = true
GROUP BY p.module
ORDER BY p.module;
"

# 7. Check email_automation permissions specifically
echo ""
echo "==============================================="
echo "7. Email Automation Permissions"
echo "==============================================="
psql "$DATABASE_URL" -c "
SELECT
    code,
    name,
    path,
    level,
    is_active
FROM permissions
WHERE code LIKE 'email_automation%'
ORDER BY path;
"

echo ""
echo "Email automation grants for super_admin:"
psql "$DATABASE_URL" -c "
SELECT
    p.code,
    p.path,
    rp.granted
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.code LIKE 'email_automation%'
ORDER BY p.path;
"

# 8. Identify missing modules
echo ""
echo "==============================================="
echo "8. Missing Modules Analysis"
echo "==============================================="
echo "Expected modules (17 total):"
echo "users, candidates, applications, email_templates, email_logs,"
echo "email_automation, reports, talent_pool, system, vote_show,"
echo "assets, contracts, analytics, calendar, network,"
echo "user_resources, evaluation, routing_templates, master_data,"
echo "migrations, system_debug"
echo ""
echo "Actual modules in database (level 0):"
psql "$DATABASE_URL" -c "
SELECT
    string_agg(code, ', ' ORDER BY code) as modules
FROM permissions
WHERE level = 0 AND is_active = true;
"

# 9. Summary and recommendations
echo ""
echo "==============================================="
echo "📊 Summary & Recommendations"
echo "==============================================="

# Get counts
MODULE_COUNT=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM permissions WHERE level = 0 AND is_active = true;")
TOTAL_PERMS=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM get_all_permissions_list();")
EMAIL_AUTO_COUNT=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM permissions WHERE code LIKE 'email_automation%' AND is_active = true;")

echo ""
echo "Current Status:"
echo "- Active modules (level 0): $MODULE_COUNT (Expected: 17+)"
echo "- Total permissions: $TOTAL_PERMS (Expected: 100+)"
echo "- Email automation permissions: $EMAIL_AUTO_COUNT (Expected: 7+)"
echo ""

if [ "$MODULE_COUNT" -lt 17 ]; then
    echo "❌ ISSUE FOUND: Missing modules!"
    echo "   Only $MODULE_COUNT modules found, expected at least 17"
    echo ""
    echo "   FIX: Run the migration script:"
    echo "   bash run-permissions-migration.sh"
    echo ""
fi

if [ "$EMAIL_AUTO_COUNT" -lt 7 ]; then
    echo "❌ ISSUE FOUND: Missing email_automation permissions!"
    echo "   Only $EMAIL_AUTO_COUNT found, expected 7"
    echo ""
    echo "   FIX: Run the migration script:"
    echo "   bash run-permissions-migration.sh"
    echo ""
fi

if [ "$MODULE_COUNT" -ge 17 ] && [ "$EMAIL_AUTO_COUNT" -ge 7 ]; then
    echo "✅ All checks passed!"
    echo "   Database has all required permissions"
    echo ""
    echo "   If UI still shows issues:"
    echo "   1. Clear browser cache (Ctrl + Shift + Delete)"
    echo "   2. Hard refresh (Ctrl + F5)"
    echo "   3. Log out and log back in"
    echo "   4. Check browser console for errors"
fi

echo ""
echo "==============================================="
echo "Done!"
echo "==============================================="

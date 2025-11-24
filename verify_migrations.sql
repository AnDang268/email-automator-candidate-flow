-- Verify migrations have been applied
SELECT version, name, executed_at
FROM supabase_migrations.schema_migrations
WHERE version LIKE '202511%'
ORDER BY version DESC
LIMIT 15;

-- Quick check: Email automation permissions exist?
SELECT COUNT(*) as email_auto_perms
FROM permissions
WHERE code LIKE 'email_automation%';

-- Quick check: RPC functions exist?
SELECT proname as function_name
FROM pg_proc
WHERE proname IN (
    'get_permission_structure',
    'update_role_permissions',
    'insert_permissions_from_jsonb'
)
ORDER BY proname;

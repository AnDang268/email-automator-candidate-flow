-- Check actual role_permissions structure

-- Query 1: What columns does role_permissions have?
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'role_permissions'
ORDER BY ordinal_position;

-- Query 2: Check if roles table stores permissions as JSONB
SELECT 
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'roles'
  AND column_name LIKE '%permission%'
ORDER BY ordinal_position;

-- Query 3: Sample role data
SELECT 
    id,
    name,
    code,
    jsonb_typeof(permissions) as permissions_type,
    jsonb_pretty(permissions) as permissions_sample
FROM roles
LIMIT 1;

-- Query 4: If using JSONB, check structure
SELECT 
    name,
    permissions->'company_wiki' as wiki_permissions
FROM roles
WHERE permissions ? 'company_wiki'
LIMIT 3;

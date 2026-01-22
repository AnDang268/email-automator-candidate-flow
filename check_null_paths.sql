-- Check for permissions with NULL paths which crash the recursive RPC
SELECT count(*) as null_path_count
FROM permissions
WHERE path IS NULL;

-- Detail of problematic rows
SELECT id, code, name, path, level, is_active
FROM permissions
WHERE path IS NULL
OR path = '';

-- Check specifically level 0 items (Modules) which are used as root keys
SELECT id, code, name, path, level
FROM permissions
WHERE level = 0
AND (path IS NULL OR path = '');

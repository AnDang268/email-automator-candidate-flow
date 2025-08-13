-- Check current roles table structure and data
\d+ roles;

-- Show current roles data
SELECT * FROM roles LIMIT 5;

-- Check column names
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'roles' 
ORDER BY ordinal_position;
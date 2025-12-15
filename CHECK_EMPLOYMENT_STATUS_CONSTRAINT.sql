-- CHECK: What are the valid values for employment_status?

-- Method 1: Check constraint definition
SELECT 
  con.conname AS constraint_name,
  pg_get_constraintdef(con.oid) AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
WHERE rel.relname = 'profiles'
  AND con.conname LIKE '%employment_status%';

-- Method 2: Check column definition
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
  AND column_name = 'employment_status';

-- Method 3: Get sample values from existing data
SELECT DISTINCT employment_status
FROM profiles
WHERE employment_status IS NOT NULL
ORDER BY employment_status;

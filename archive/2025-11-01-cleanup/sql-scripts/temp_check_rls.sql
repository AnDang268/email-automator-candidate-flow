-- Check RLS policies for app_config table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'app_config'
ORDER BY policyname;

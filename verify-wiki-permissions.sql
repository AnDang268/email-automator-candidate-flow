-- 🔍 Verify Wiki Permissions Configuration
-- Run this to check if wiki permissions are properly configured for a user

-- Replace this email with the user you want to check
DO $$
DECLARE
  test_email TEXT := 'your.email@example.com';  -- ⚠️ CHANGE THIS
  user_role_code TEXT;
  user_role_name TEXT;
  wiki_view BOOLEAN;
  wiki_add BOOLEAN;
  wiki_edit BOOLEAN;
  wiki_delete BOOLEAN;
  wiki_admin BOOLEAN;
BEGIN
  -- Get user's role from profiles (uses role_code column)
  SELECT p.role_code
  INTO user_role_code
  FROM profiles p
  WHERE p.email = test_email;

  IF user_role_code IS NULL THEN
    RAISE NOTICE '❌ User not found: %', test_email;
    RETURN;
  END IF;

  -- Get role name and wiki permissions from roles table
  SELECT 
    r.role_name,
    (r.permissions->'company_wiki'->>'view')::boolean,
    (r.permissions->'company_wiki'->>'add')::boolean,
    (r.permissions->'company_wiki'->>'edit')::boolean,
    (r.permissions->'company_wiki'->>'delete')::boolean
  INTO user_role_name, wiki_view, wiki_add, wiki_edit, wiki_delete
  FROM roles r
  WHERE r.role_code = user_role_code;

  -- Check if user is wiki admin (has delete permission)
  wiki_admin := COALESCE(wiki_delete, false);

  -- Print results
  RAISE NOTICE '';
  RAISE NOTICE '=== 👤 USER: % ===', test_email;
  RAISE NOTICE 'Role: %', user_role_name;
  RAISE NOTICE '';
  RAISE NOTICE '=== 📋 WIKI PERMISSIONS ===';
  RAISE NOTICE 'View (company_wiki.view):     %', CASE WHEN wiki_view THEN '✅ Enabled' ELSE '❌ Disabled' END;
  RAISE NOTICE 'Add (company_wiki.add):       %', CASE WHEN wiki_add THEN '✅ Enabled' ELSE '❌ Disabled' END;
  RAISE NOTICE 'Edit (company_wiki.edit):     %', CASE WHEN wiki_edit THEN '✅ Enabled' ELSE '❌ Disabled' END;
  RAISE NOTICE 'Delete (company_wiki.delete): %', CASE WHEN wiki_delete THEN '✅ Enabled' ELSE '❌ Disabled' END;
  RAISE NOTICE '';
  RAISE NOTICE '=== 🎯 SIDEBAR VISIBILITY ===';
  RAISE NOTICE 'Wiki menu (requires view):       %', CASE WHEN wiki_view THEN '✅ VISIBLE' ELSE '❌ HIDDEN' END;
  RAISE NOTICE 'Wiki Admin menu (requires delete): %', CASE WHEN wiki_admin THEN '✅ VISIBLE' ELSE '❌ HIDDEN' END;
  RAISE NOTICE '';
  
END $$;

-- 📊 Show all roles and their wiki permissions
SELECT 
  r.role_name,
  r.permissions->'company_wiki'->>'view' as wiki_view,
  r.permissions->'company_wiki'->>'add' as wiki_add,
  r.permissions->'company_wiki'->>'edit' as wiki_edit,
  r.permissions->'company_wiki'->>'delete' as wiki_delete,
  CASE 
    WHEN (r.permissions->'company_wiki'->>'view')::boolean THEN '✅' 
    ELSE '❌' 
  END as "Wiki Menu Visible",
  CASE 
    WHEN (r.permissions->'company_wiki'->>'delete')::boolean THEN '✅' 
    ELSE '❌' 
  END as "Wiki Admin Visible"
FROM roles r
ORDER BY r.role_name;

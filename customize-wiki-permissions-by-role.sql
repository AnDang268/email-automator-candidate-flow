-- 🎯 Assign Wiki Permissions by Role (Customized)
-- After running fix-wiki-permissions.sql, use this to customize per role

DO $$
DECLARE
  super_admin_id UUID;
  hr_admin_id UUID;
  hr_manager_id UUID;
  hr_staff_id UUID;
  regular_user_id UUID;
  admin_id UUID;
  viewer_id UUID;
  vote_admin_id UUID;
BEGIN
  -- Get role IDs (adjust names to match your database)
  SELECT id INTO super_admin_id FROM roles WHERE name = 'Super Administrator';
  SELECT id INTO hr_admin_id FROM roles WHERE name = 'HR Administrator';
  SELECT id INTO hr_manager_id FROM roles WHERE name = 'HR Manager';
  SELECT id INTO hr_staff_id FROM roles WHERE name = 'HR Staff';
  SELECT id INTO regular_user_id FROM roles WHERE name = 'Regular User';
  SELECT id INTO admin_id FROM roles WHERE name = 'Administrator';
  SELECT id INTO viewer_id FROM roles WHERE name = 'Viewer';
  SELECT id INTO vote_admin_id FROM roles WHERE name = 'Vote Administrator';

  RAISE NOTICE '🔧 Customizing wiki permissions per role...';
  RAISE NOTICE '';

  -- ========================================================================
  -- 1. Super Administrator & Administrator - FULL ACCESS
  -- ========================================================================
  IF super_admin_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_id, id, true
    FROM permissions WHERE code LIKE 'company_wiki%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    RAISE NOTICE '✅ Super Administrator - Full access';
  END IF;

  IF admin_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT admin_id, id, true
    FROM permissions WHERE code LIKE 'company_wiki%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    RAISE NOTICE '✅ Administrator - Full access';
  END IF;

  -- ========================================================================
  -- 2. HR Administrator - FULL ACCESS
  -- ========================================================================
  IF hr_admin_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT hr_admin_id, id, true
    FROM permissions WHERE code LIKE 'company_wiki%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    RAISE NOTICE '✅ HR Administrator - Full access';
  END IF;

  -- ========================================================================
  -- 3. HR Manager - VIEW + ADMIN ACCESS
  -- ========================================================================
  IF hr_manager_id IS NOT NULL THEN
    -- Module + Public + Detail + Admin pages
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT hr_manager_id, id, true
    FROM permissions 
    WHERE code IN (
      'company_wiki',
      'company_wiki_public',
      'company_wiki_detail', 
      'company_wiki_admin',
      'company_wiki_notifications'
    ) OR code LIKE 'company_wiki_public_%'
      OR code LIKE 'company_wiki_detail_%'
      OR code LIKE 'company_wiki_admin_%'
      OR code LIKE 'company_wiki_notifications_%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    RAISE NOTICE '✅ HR Manager - View + Admin access';
  END IF;

  -- ========================================================================
  -- 4. HR Staff - VIEW ONLY (no admin)
  -- ========================================================================
  IF hr_staff_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT hr_staff_id, id, true
    FROM permissions 
    WHERE code IN (
      'company_wiki',
      'company_wiki_public',
      'company_wiki_detail',
      'company_wiki_notifications'
    ) OR code LIKE 'company_wiki_public_%'
      OR code LIKE 'company_wiki_detail_%'
      OR code LIKE 'company_wiki_notifications_%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    RAISE NOTICE '✅ HR Staff - View only (no admin)';
  END IF;

  -- ========================================================================
  -- 5. Regular User - VIEW ONLY
  -- ========================================================================
  IF regular_user_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT regular_user_id, id, true
    FROM permissions 
    WHERE code IN (
      'company_wiki',
      'company_wiki_public',
      'company_wiki_detail',
      'company_wiki_notifications'
    ) OR code LIKE 'company_wiki_public_view'
      OR code LIKE 'company_wiki_detail_view'
      OR code LIKE 'company_wiki_detail_acknowledge'
      OR code LIKE 'company_wiki_notifications_view'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    RAISE NOTICE '✅ Regular User - View only';
  END IF;

  -- ========================================================================
  -- 6. Viewer - VIEW ONLY (minimal)
  -- ========================================================================
  IF viewer_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT viewer_id, id, true
    FROM permissions 
    WHERE code IN (
      'company_wiki',
      'company_wiki_public_view',
      'company_wiki_detail_view'
    )
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    RAISE NOTICE '✅ Viewer - View only (minimal)';
  END IF;

  -- ========================================================================
  -- 7. Vote Administrator - NO WIKI ACCESS (unless needed)
  -- ========================================================================
  IF vote_admin_id IS NOT NULL THEN
    -- Optionally grant view access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT vote_admin_id, id, true
    FROM permissions 
    WHERE code IN (
      'company_wiki',
      'company_wiki_public_view',
      'company_wiki_detail_view'
    )
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    RAISE NOTICE '✅ Vote Administrator - View only';
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '🎉 Wiki permissions customization completed!';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Summary:';
  RAISE NOTICE '  • Super Admin, Admin, HR Admin: Full access';
  RAISE NOTICE '  • HR Manager: View + Admin';
  RAISE NOTICE '  • HR Staff, Regular User: View only';
  RAISE NOTICE '  • Viewer: Minimal view';
  RAISE NOTICE '  • Vote Admin: View only';
END $$;

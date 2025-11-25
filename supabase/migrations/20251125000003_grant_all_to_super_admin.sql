-- ============================================================================
-- Grant ALL permissions to super_admin role
-- ============================================================================
-- This migration ensures super_admin has access to all features in the system

DO $$
DECLARE
  super_admin_role_id UUID;
  permission_count INTEGER;
BEGIN
  -- Get super_admin role ID
  SELECT id INTO super_admin_role_id
  FROM roles
  WHERE code = 'super_admin';

  IF super_admin_role_id IS NULL THEN
    RAISE EXCEPTION 'super_admin role not found!';
  END IF;

  -- Clear existing permissions for super_admin (clean slate)
  DELETE FROM role_permissions WHERE role_id = super_admin_role_id;

  -- Grant ALL active permissions to super_admin
  INSERT INTO role_permissions (role_id, permission_id, granted)
  SELECT
    super_admin_role_id,
    id,
    true
  FROM permissions
  WHERE is_active = true;

  -- Get count
  SELECT COUNT(*) INTO permission_count
  FROM role_permissions
  WHERE role_id = super_admin_role_id;

  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ Granted % permissions to super_admin', permission_count;
  RAISE NOTICE '============================================';
END $$;

-- Verify the grant
DO $$
DECLARE
  perm_count INTEGER;
  module_count INTEGER;
BEGIN
  -- Count total permissions for super_admin
  SELECT COUNT(DISTINCT p.id) INTO perm_count
  FROM permissions p
  JOIN role_permissions rp ON p.id = rp.permission_id
  JOIN roles r ON rp.role_id = r.id
  WHERE r.code = 'super_admin' AND rp.granted = true;

  -- Count modules
  SELECT COUNT(DISTINCT module) INTO module_count
  FROM permissions p
  JOIN role_permissions rp ON p.id = rp.permission_id
  JOIN roles r ON rp.role_id = r.id
  WHERE r.code = 'super_admin' AND rp.granted = true;

  RAISE NOTICE 'Verification:';
  RAISE NOTICE '  - Total permissions: %', perm_count;
  RAISE NOTICE '  - Unique modules: %', module_count;

  IF perm_count = 0 THEN
    RAISE WARNING '⚠️ No permissions granted to super_admin!';
  END IF;
END $$;

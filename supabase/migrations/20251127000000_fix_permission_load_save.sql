-- ===========================================================================
-- FIX PERMISSION LOAD/SAVE ISSUES
-- ===========================================================================
-- This migration fixes:
-- 1. Permissions not loading correctly after save
-- 2. Missing "Email đã lên lịch" tab in Dashboard (email_automation.scheduled)
-- 3. Permissions being lost when reopening the edit dialog
-- ===========================================================================

-- 1. Ensure email_automation.scheduled permissions exist
DO $$
DECLARE
  email_automation_module_id UUID;
  scheduled_page_id UUID;
  super_admin_role_id UUID;
  hr_admin_role_id UUID;
BEGIN
  -- Get or create email_automation module
  SELECT id INTO email_automation_module_id
  FROM permissions
  WHERE code = 'email_automation' AND level = 0;

  IF email_automation_module_id IS NULL THEN
    INSERT INTO permissions (
      code, name, path, module, level, parent_id, is_active, metadata
    ) VALUES (
      'email_automation', 'Email Automation', 'email_automation', 'email_automation', 0, NULL, true,
      jsonb_build_object('ui_label', 'Email Automation', 'ui_order', 5)
    ) RETURNING id INTO email_automation_module_id;
    RAISE NOTICE '✅ Created email_automation module';
  END IF;

  -- Ensure scheduled page exists (this is what Dashboard looks for!)
  INSERT INTO permissions (
    code, name, path, module, level, parent_id, is_active, metadata
  ) VALUES (
    'email_automation_scheduled',
    'Scheduled Emails',
    'email_automation.scheduled',
    'email_automation',
    1,
    email_automation_module_id,
    true,
    jsonb_build_object(
      'ui_label', 'Email đã lên lịch',
      'ui_order', 1,
      'description', 'Quản lý email đã đặt lịch'
    )
  )
  ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    metadata = EXCLUDED.metadata,
    is_active = true
  RETURNING id INTO scheduled_page_id;

  -- Add actions for scheduled page
  INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
  VALUES
    ('email_automation_scheduled_view', 'View Scheduled Emails', 'email_automation.scheduled.view',
     'email_automation', 2, scheduled_page_id, true, jsonb_build_object('ui_label', 'Xem')),
    ('email_automation_scheduled_add', 'Add Scheduled Email', 'email_automation.scheduled.add',
     'email_automation', 2, scheduled_page_id, true, jsonb_build_object('ui_label', 'Thêm')),
    ('email_automation_scheduled_edit', 'Edit Scheduled Email', 'email_automation.scheduled.edit',
     'email_automation', 2, scheduled_page_id, true, jsonb_build_object('ui_label', 'Sửa')),
    ('email_automation_scheduled_delete', 'Delete Scheduled Email', 'email_automation.scheduled.delete',
     'email_automation', 2, scheduled_page_id, true, jsonb_build_object('ui_label', 'Xóa'))
  ON CONFLICT (code) DO UPDATE SET
    is_active = true,
    metadata = EXCLUDED.metadata;

  -- Grant to super_admin
  SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
  SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';

  IF super_admin_role_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.path LIKE 'email_automation.scheduled%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    RAISE NOTICE '✅ Granted email_automation.scheduled permissions to super_admin';
  END IF;

  -- Also grant to hr_admin
  IF hr_admin_role_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT hr_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.path LIKE 'email_automation.scheduled%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    RAISE NOTICE '✅ Granted email_automation.scheduled permissions to hr_admin';
  END IF;

  RAISE NOTICE '✅ Email Automation Scheduled permissions configured';
END $$;

-- 3. Fix get_role_permissions_relational to return complete structure
CREATE OR REPLACE FUNCTION get_role_permissions_relational(p_role_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result JSONB := '{}'::jsonb;
    perm_record RECORD;
    path_parts TEXT[];
    i INTEGER;
    current_obj JSONB;
BEGIN
    RAISE NOTICE '🔍 Loading permissions for role: %', p_role_code;

    -- Get all granted permissions for the role
    FOR perm_record IN
        SELECT perm.path, perm.code
        FROM permissions perm
        JOIN role_permissions rp ON perm.id = rp.permission_id
        JOIN roles r ON rp.role_id = r.id
        WHERE r.code = p_role_code
          AND rp.granted = true
          AND perm.is_active = true
        ORDER BY perm.path
    LOOP
        CONTINUE WHEN perm_record.path IS NULL OR perm_record.path = '';

        path_parts := string_to_array(perm_record.path, '.');

        -- Build nested structure
        FOR i IN 1..array_length(path_parts, 1) LOOP
            IF i = array_length(path_parts, 1) THEN
                -- Last element is the permission value (set to true)
                result := jsonb_set(
                    result,
                    path_parts[1:i],
                    'true'::jsonb,
                    true
                );
            ELSE
                -- Intermediate levels (ensure object exists)
                current_obj := result #> path_parts[1:i];
                IF current_obj IS NULL OR jsonb_typeof(current_obj) != 'object' THEN
                    result := jsonb_set(
                        result,
                        path_parts[1:i],
                        '{}'::jsonb,
                        true
                    );
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    -- Log successful load (count top-level keys)
    RAISE NOTICE '✅ Loaded permissions for role: %', p_role_code;

    RETURN result;
END;
$$;

COMMENT ON FUNCTION get_role_permissions_relational IS
'Get role permissions in nested JSONB format - FIXED to preserve all nested structures';

-- 4. Verify the fix
DO $$
DECLARE
    test_perms JSONB;
    perm_count INTEGER;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'VERIFYING PERMISSION FIX';
    RAISE NOTICE '==========================================';

    -- Check email_automation.scheduled permissions
    SELECT COUNT(*) INTO perm_count
    FROM permissions
    WHERE path LIKE 'email_automation.scheduled%';

    RAISE NOTICE '✅ Found % email_automation.scheduled permissions', perm_count;

    -- Test loading super_admin permissions
    SELECT get_role_permissions_relational('super_admin') INTO test_perms;

    IF test_perms ? 'email_automation' THEN
        RAISE NOTICE '✅ super_admin has email_automation permissions';

        IF (test_perms->'email_automation') ? 'scheduled' THEN
            RAISE NOTICE '✅ super_admin has email_automation.scheduled permissions';
            RAISE NOTICE '✅ Dashboard tab "Email đã lên lịch" will now be visible!';
        ELSE
            RAISE WARNING '⚠️ super_admin missing email_automation.scheduled permissions';
        END IF;
    ELSE
        RAISE WARNING '⚠️ super_admin missing email_automation permissions';
    END IF;

    RAISE NOTICE '==========================================';
    RAISE NOTICE 'PERMISSION FIX COMPLETE';
    RAISE NOTICE '==========================================';
END $$;

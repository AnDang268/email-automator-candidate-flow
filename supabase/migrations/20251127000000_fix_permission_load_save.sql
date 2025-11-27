-- ===========================================================================
-- FIX PERMISSION LOAD/SAVE ISSUES
-- ===========================================================================
-- This migration fixes:
-- 1. Permissions not loading correctly after save
-- 2. Missing "Danh sách đã đặt lịch" tab in permission UI
-- 3. Permissions being lost when reopening the edit dialog
-- ===========================================================================

-- 1. Ensure "Danh sách đã đặt lịch" page exists under candidates module
DO $$
DECLARE
  candidates_module_id UUID;
  scheduled_page_id UUID;
BEGIN
  -- Get candidates module ID
  SELECT id INTO candidates_module_id
  FROM permissions
  WHERE code = 'candidates' AND level = 0;

  -- If candidates module doesn't exist, create it
  IF candidates_module_id IS NULL THEN
    INSERT INTO permissions (
      code, name, path, module, level, parent_id, is_active, metadata
    ) VALUES (
      'candidates', 'Candidates', 'candidates', 'candidates', 0, NULL, true,
      jsonb_build_object('ui_label', 'Ứng viên', 'ui_order', 2)
    ) RETURNING id INTO candidates_module_id;
    RAISE NOTICE '✅ Created candidates module';
  END IF;

  -- Ensure scheduled_emails page exists
  INSERT INTO permissions (
    code, name, path, module, level, parent_id, is_active, metadata
  ) VALUES (
    'candidates_scheduled_emails',
    'Scheduled Emails',
    'candidates.scheduled_emails',
    'candidates',
    1,
    candidates_module_id,
    true,
    jsonb_build_object(
      'ui_label', 'Danh sách đã đặt lịch',
      'ui_order', 3,
      'description', 'Quản lý email đã đặt lịch'
    )
  )
  ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    metadata = EXCLUDED.metadata,
    is_active = true
  RETURNING id INTO scheduled_page_id;

  -- Add actions for scheduled_emails page
  INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
  VALUES
    ('candidates_scheduled_emails_view', 'View Scheduled Emails', 'candidates.scheduled_emails.view',
     'candidates', 2, scheduled_page_id, true, jsonb_build_object('ui_label', 'Xem')),
    ('candidates_scheduled_emails_add', 'Add Scheduled Email', 'candidates.scheduled_emails.add',
     'candidates', 2, scheduled_page_id, true, jsonb_build_object('ui_label', 'Thêm')),
    ('candidates_scheduled_emails_edit', 'Edit Scheduled Email', 'candidates.scheduled_emails.edit',
     'candidates', 2, scheduled_page_id, true, jsonb_build_object('ui_label', 'Sửa')),
    ('candidates_scheduled_emails_delete', 'Delete Scheduled Email', 'candidates.scheduled_emails.delete',
     'candidates', 2, scheduled_page_id, true, jsonb_build_object('ui_label', 'Xóa'))
  ON CONFLICT (code) DO UPDATE SET
    is_active = true,
    metadata = EXCLUDED.metadata;

  RAISE NOTICE '✅ Ensured scheduled_emails permissions exist';
END $$;

-- 2. Grant scheduled_emails permissions to super_admin
DO $$
DECLARE
  super_admin_role_id UUID;
BEGIN
  SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';

  IF super_admin_role_id IS NOT NULL THEN
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.path LIKE 'candidates.scheduled_emails%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    RAISE NOTICE '✅ Granted scheduled_emails permissions to super_admin';
  END IF;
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

    -- Check scheduled_emails permissions
    SELECT COUNT(*) INTO perm_count
    FROM permissions
    WHERE path LIKE 'candidates.scheduled_emails%';

    RAISE NOTICE '✅ Found % scheduled_emails permissions', perm_count;

    -- Test loading super_admin permissions
    SELECT get_role_permissions_relational('super_admin') INTO test_perms;

    IF test_perms ? 'candidates' THEN
        RAISE NOTICE '✅ super_admin has candidates permissions';

        IF (test_perms->'candidates') ? 'scheduled_emails' THEN
            RAISE NOTICE '✅ super_admin has scheduled_emails permissions';
        ELSE
            RAISE WARNING '⚠️ super_admin missing scheduled_emails permissions';
        END IF;
    ELSE
        RAISE WARNING '⚠️ super_admin missing candidates permissions';
    END IF;

    RAISE NOTICE '==========================================';
    RAISE NOTICE 'PERMISSION FIX COMPLETE';
    RAISE NOTICE '==========================================';
END $$;

-- ============================================================================
-- Add "Email đã đặt lịch" (Scheduled Emails) permission to Candidates module
-- ============================================================================
-- This adds a new page under the Candidates module for managing scheduled emails

-- First, ensure the candidates module exists
INSERT INTO permissions (
  code,
  name,
  path,
  module,
  level,
  parent_id,
  is_active,
  metadata
)
VALUES (
  'candidates',
  'Candidates',
  'candidates',
  'candidates',
  0,
  NULL,
  true,
  jsonb_build_object(
    'ui_label', 'Người dùng',
    'ui_order', 2,
    'description', 'Candidate management module'
  )
)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  metadata = EXCLUDED.metadata;

-- Add scheduled emails page with actions
DO $$
DECLARE
  candidates_module_id UUID;
  scheduled_page_id UUID;
BEGIN
  -- Get candidates module ID
  SELECT id INTO candidates_module_id
  FROM permissions
  WHERE code = 'candidates' AND level = 0;

  -- Insert scheduled emails page (if not exists)
  INSERT INTO permissions (
    code,
    name,
    path,
    module,
    level,
    parent_id,
    is_active,
    metadata
  )
  VALUES (
    'candidates_scheduled_emails',
    'Scheduled Emails',
    'candidates.scheduled_emails',
    'candidates',
    1,
    candidates_module_id,
    true,
    jsonb_build_object(
      'ui_label', 'Email đã đặt lịch',
      'ui_order', 3,
      'description', 'View and manage scheduled emails for candidates'
    )
  )
  ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    metadata = EXCLUDED.metadata
  RETURNING id INTO scheduled_page_id;

  -- Add actions for scheduled emails page
  -- View action
  INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
  VALUES (
    'candidates_scheduled_emails_view',
    'View Scheduled Emails',
    'candidates.scheduled_emails.view',
    'candidates',
    2,
    scheduled_page_id,
    true,
    jsonb_build_object('ui_label', 'Xem', 'ui_order', 1)
  )
  ON CONFLICT (code) DO NOTHING;

  -- Add action
  INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
  VALUES (
    'candidates_scheduled_emails_add',
    'Add Scheduled Email',
    'candidates.scheduled_emails.add',
    'candidates',
    2,
    scheduled_page_id,
    true,
    jsonb_build_object('ui_label', 'Thêm', 'ui_order', 2)
  )
  ON CONFLICT (code) DO NOTHING;

  -- Edit action
  INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
  VALUES (
    'candidates_scheduled_emails_edit',
    'Edit Scheduled Email',
    'candidates.scheduled_emails.edit',
    'candidates',
    2,
    scheduled_page_id,
    true,
    jsonb_build_object('ui_label', 'Sửa', 'ui_order', 3)
  )
  ON CONFLICT (code) DO NOTHING;

  -- Delete action
  INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
  VALUES (
    'candidates_scheduled_emails_delete',
    'Delete Scheduled Email',
    'candidates.scheduled_emails.delete',
    'candidates',
    2,
    scheduled_page_id,
    true,
    jsonb_build_object('ui_label', 'Xóa', 'ui_order', 4)
  )
  ON CONFLICT (code) DO NOTHING;

  RAISE NOTICE '✅ Added "Email đã đặt lịch" permissions to Candidates module';
END $$;

-- Grant permissions to super_admin role
DO $$
DECLARE
  super_admin_role_id UUID;
BEGIN
  -- Get super_admin role ID
  SELECT id INTO super_admin_role_id
  FROM roles
  WHERE code = 'super_admin';

  IF super_admin_role_id IS NOT NULL THEN
    -- Grant all scheduled email permissions to super_admin
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT
      super_admin_role_id,
      p.id,
      true
    FROM permissions p
    WHERE p.path LIKE 'candidates.scheduled_emails%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    RAISE NOTICE '✅ Granted scheduled email permissions to super_admin';
  END IF;
END $$;

-- Verify the permissions were added
DO $$
DECLARE
  perm_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO perm_count
  FROM permissions
  WHERE path LIKE 'candidates.scheduled_emails%';

  RAISE NOTICE '============================================';
  RAISE NOTICE 'Added % scheduled email permissions', perm_count;
  RAISE NOTICE '============================================';
END $$;

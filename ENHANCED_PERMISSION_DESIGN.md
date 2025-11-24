# ENHANCED PERMISSION SYSTEM DESIGN

## 🎯 Requirements

### 1. Phân quyền theo nhóm & cá nhân
- **Role-level permissions**: Quyền mặc định theo role (hiện tại)
- **User-level permissions**: Override quyền cho từng user cụ thể
- **Priority**: User permissions > Role permissions

### 2. Phân quyền chi tiết
- **Module level**: email_automation
- **Page level**: email_automation.scheduled
- **Tab level**: email_automation.scheduled.templates
- **Button level**: email_automation.scheduled.send_now_button

### 3. Quyền ẩn/hiện UI elements
- **Menu visibility**: Show/hide pages trong sidebar
- **Tab visibility**: Show/hide tabs trong page
- **Button visibility**: Show/hide buttons, actions

---

## 📊 Database Schema

### Current Structure
```
permissions (master list)
  ├── id, code, name, path, level
  └── metadata (JSONB) → ui_visibility config

role_permissions (role → permissions mapping)
  ├── role_id, permission_id
  └── granted_at

roles
  └── id, code, name

users
  └── id, email, role_id
```

### NEW: User-Level Permissions Override

```sql
-- NEW TABLE: user_permissions
CREATE TABLE user_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN NOT NULL DEFAULT true,  -- true = grant, false = revoke
    granted_by UUID REFERENCES auth.users(id),
    granted_at TIMESTAMP DEFAULT NOW(),
    reason TEXT,  -- Why this override was applied
    expires_at TIMESTAMP,  -- Optional expiry
    UNIQUE(user_id, permission_id)
);

CREATE INDEX idx_user_permissions_user ON user_permissions(user_id);
CREATE INDEX idx_user_permissions_permission ON user_permissions(permission_id);
```

### Enhanced Permission Metadata

```sql
-- Update permissions table metadata structure
-- metadata JSONB structure:
{
  "ui_label": "Email đã đặt lịch",
  "ui_order": 1,
  "ui_visibility": {
    "menu": true,           -- Show in sidebar menu
    "tab": true,            -- Show as tab
    "always_hidden": false  -- Force hidden (admin only)
  },
  "ui_components": {
    "buttons": {
      "send_now": {
        "label": "Gửi ngay",
        "action": "send",
        "permission_path": "email_automation.scheduled.send"
      },
      "schedule": {
        "label": "Đặt lịch",
        "action": "schedule",
        "permission_path": "email_automation.scheduled.add"
      }
    }
  },
  "description_long": "Chi tiết về permission này"
}
```

---

## 🔄 Permission Resolution Flow

### Priority Order
```
1. User REVOKE (granted = false) → DENY (highest priority)
2. User GRANT (granted = true) → ALLOW
3. Role permissions → ALLOW/DENY
4. Default → DENY (lowest priority)
```

### Example Scenarios

**Scenario 1: User override grants extra permission**
```
Role: staff → email_automation.scheduled.view = false
User: john@example.com → email_automation.scheduled.view = true
Result: ALLOW (user override wins)
```

**Scenario 2: User override revokes permission**
```
Role: admin → email_automation.scheduled.delete = true
User: mary@example.com → email_automation.scheduled.delete = false
Result: DENY (user revoke wins)
```

**Scenario 3: Temporary permission**
```
User: bob@example.com → email_automation.worker.edit = true
expires_at: 2025-12-31 23:59:59
Result after expiry: Falls back to role permissions
```

---

## 🛠️ RPC Functions

### 1. Get User Permissions (with override)

```sql
CREATE FUNCTION get_user_permissions_with_override(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
    role_perms JSONB;
    user_overrides JSONB;
    final_perms JSONB;
BEGIN
    -- Get role permissions (existing function)
    SELECT get_user_permissions_relational(p_user_id) INTO role_perms;

    -- Get user-specific overrides
    SELECT jsonb_object_agg(
        p.path,
        up.granted
    ) INTO user_overrides
    FROM user_permissions up
    JOIN permissions p ON p.id = up.permission_id
    WHERE up.user_id = p_user_id
    AND (up.expires_at IS NULL OR up.expires_at > NOW());

    -- Merge: User overrides take precedence
    final_perms := role_perms;

    -- Apply user overrides recursively
    FOR path_key, granted_value IN
        SELECT * FROM jsonb_each(user_overrides)
    LOOP
        -- Set nested permission value
        final_perms := set_nested_jsonb_value(final_perms, path_key, granted_value);
    END LOOP;

    RETURN final_perms;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 2. Grant User Permission

```sql
CREATE FUNCTION grant_user_permission(
    p_user_id UUID,
    p_permission_code TEXT,
    p_granted BOOLEAN DEFAULT true,
    p_reason TEXT DEFAULT NULL,
    p_expires_at TIMESTAMP DEFAULT NULL
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
DECLARE
    v_permission_id UUID;
    v_granted_by UUID;
BEGIN
    -- Get current user
    v_granted_by := auth.uid();

    -- Find permission
    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false, 'Permission not found: ' || p_permission_code;
        RETURN;
    END IF;

    -- Insert or update user permission
    INSERT INTO user_permissions (
        user_id, permission_id, granted, granted_by, reason, expires_at
    )
    VALUES (
        p_user_id, v_permission_id, p_granted, v_granted_by, p_reason, p_expires_at
    )
    ON CONFLICT (user_id, permission_id)
    DO UPDATE SET
        granted = p_granted,
        granted_by = v_granted_by,
        granted_at = NOW(),
        reason = p_reason,
        expires_at = p_expires_at;

    RETURN QUERY SELECT true, 'User permission updated successfully';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 3. Get Permission UI Config

```sql
CREATE FUNCTION get_permission_ui_config(p_permission_path TEXT)
RETURNS JSONB AS $$
DECLARE
    ui_config JSONB;
BEGIN
    SELECT metadata->'ui_visibility' INTO ui_config
    FROM permissions
    WHERE path = p_permission_path
    AND is_active = true;

    RETURN COALESCE(ui_config, '{
        "menu": true,
        "tab": true,
        "always_hidden": false
    }'::jsonb);
END;
$$ LANGUAGE plpgsql;
```

---

## 🎨 Frontend Implementation

### 1. Enhanced usePermissions Hook

```typescript
// Add user override support
const usePermissions = () => {
  const [permissions, setPermissions] = useState({});
  const [userOverrides, setUserOverrides] = useState({});

  useEffect(() => {
    const loadPermissions = async () => {
      const { data } = await supabase.rpc(
        'get_user_permissions_with_override',
        { p_user_id: user.id }
      );
      setPermissions(data);
    };
    loadPermissions();
  }, [user.id]);

  const check = (path: string): boolean => {
    // Navigate nested structure
    const parts = path.split('.');
    let current = permissions;
    for (const part of parts) {
      if (!current) return false;
      current = current[part];
    }
    return current === true;
  };

  const checkVisibility = async (path: string, type: 'menu' | 'tab' | 'button'): Promise<boolean> => {
    // Check permission first
    if (!check(path)) return false;

    // Check UI visibility config
    const { data } = await supabase.rpc('get_permission_ui_config', { p_permission_path: path });
    return data?.[type] === true;
  };

  return { permissions, check, checkVisibility };
};
```

### 2. UI Components with Visibility Control

```typescript
// Conditional Menu Item
const MenuItemWithPermission = ({ path, label, icon, children }) => {
  const { check, checkVisibility } = usePermissions();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    checkVisibility(path, 'menu').then(setVisible);
  }, [path]);

  if (!visible) return null;

  return <MenuItem icon={icon} label={label}>{children}</MenuItem>;
};

// Conditional Button
const ButtonWithPermission = ({ path, label, onClick }) => {
  const { check } = usePermissions();
  const canPerform = check(path);

  if (!canPerform) return null;

  return <Button onClick={onClick}>{label}</Button>;
};

// Usage
<MenuItemWithPermission
  path="email_automation.scheduled"
  label="Email đã đặt lịch"
>
  <ButtonWithPermission
    path="email_automation.scheduled.send"
    label="Gửi ngay"
    onClick={handleSend}
  />
</MenuItemWithPermission>
```

### 3. User Permission Management UI

```typescript
// New component: UserPermissionManager.tsx
const UserPermissionManager = ({ userId }) => {
  const [userOverrides, setUserOverrides] = useState([]);
  const [rolePermissions, setRolePermissions] = useState({});

  const grantPermission = async (permissionCode: string, granted: boolean, reason: string) => {
    await supabase.rpc('grant_user_permission', {
      p_user_id: userId,
      p_permission_code: permissionCode,
      p_granted: granted,
      p_reason: reason
    });
  };

  return (
    <div>
      <h2>Phân quyền cho user</h2>

      {/* Show role permissions (read-only) */}
      <section>
        <h3>Quyền theo Role</h3>
        <PermissionList permissions={rolePermissions} readOnly />
      </section>

      {/* Show user overrides (editable) */}
      <section>
        <h3>Quyền override cho user này</h3>
        <PermissionList
          permissions={userOverrides}
          onGrant={(code) => grantPermission(code, true, 'Manual grant')}
          onRevoke={(code) => grantPermission(code, false, 'Manual revoke')}
        />
      </section>

      {/* Add new override */}
      <section>
        <h3>Thêm quyền mới</h3>
        <PermissionSelector onSelect={grantPermission} />
      </section>
    </div>
  );
};
```

---

## 📋 Migration Plan

### Phase 1: Database Structure (Migration 1)
- Create `user_permissions` table
- Add indexes
- Add RLS policies

### Phase 2: RPC Functions (Migration 2)
- `get_user_permissions_with_override()`
- `grant_user_permission()`
- `revoke_user_permission()`
- `get_permission_ui_config()`
- Helper function: `set_nested_jsonb_value()`

### Phase 3: Update Existing Permissions (Migration 3)
- Add `ui_visibility` metadata to existing permissions
- Add button-level permissions

### Phase 4: Frontend Updates
- Update `usePermissions` hook
- Create `UserPermissionManager` component
- Add visibility checks to all UI components
- Update menu/tab/button rendering

---

## 🔐 Security & RLS

```sql
-- RLS for user_permissions table
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;

-- Users can view their own overrides
CREATE POLICY "Users can view own permissions"
ON user_permissions FOR SELECT
USING (user_id = auth.uid());

-- Only admins can grant/revoke user permissions
CREATE POLICY "Admins can manage user permissions"
ON user_permissions FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM users u
        JOIN roles r ON r.id = u.role_id
        WHERE u.id = auth.uid()
        AND r.code IN ('super_admin', 'hr_admin')
    )
);
```

---

## 📖 Usage Examples

### Example 1: Grant temporary permission
```sql
SELECT grant_user_permission(
    '123e4567-e89b-12d3-a456-426614174000',  -- user_id
    'email_automation_scheduled_delete',      -- permission_code
    true,                                      -- granted
    'Temporary access for bulk cleanup',      -- reason
    '2025-12-31 23:59:59'                     -- expires_at
);
```

### Example 2: Revoke specific permission from user
```sql
SELECT grant_user_permission(
    '123e4567-e89b-12d3-a456-426614174000',
    'email_automation_worker_edit',
    false,  -- granted = false means REVOKE
    'Security incident - revoke worker access'
);
```

### Example 3: Check permission in frontend
```typescript
const canSendEmail = await can.check('email_automation.scheduled.send');
const showSendButton = await can.checkVisibility('email_automation.scheduled.send', 'button');

if (canSendEmail && showSendButton) {
  return <Button onClick={sendEmail}>Gửi ngay</Button>;
}
return null;
```

---

## 🎯 Benefits

1. **Granular Control**: Permission từ module → page → tab → button
2. **Flexible Overrides**: Grant/revoke quyền cho từng user
3. **Temporary Access**: Set expiry cho permissions
4. **UI Visibility**: Control menu/tab/button visibility
5. **Audit Trail**: Track who granted permissions and why
6. **Priority System**: Clear resolution order (user > role > default)

---

## 🚀 Next Steps

1. Review and approve design
2. Create migrations
3. Implement RPC functions
4. Update frontend
5. Test thoroughly
6. Document for end users

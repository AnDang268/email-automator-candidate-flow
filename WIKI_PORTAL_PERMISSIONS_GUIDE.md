# 🔐 Wiki Portal Permissions Guide

## 📋 Tổng quan

Hệ thống phân quyền cho Wiki Portal được tích hợp hoàn toàn với hệ thống phân quyền relational hiện có của dự án. Permissions được tổ chức theo cấu trúc hierarchical với 3 levels:

- **Level 0**: Module (`company_wiki`)
- **Level 1**: Pages (public, detail, admin, notifications)
- **Level 2**: Actions (view, create, edit, delete, etc.)

---

## 📊 Cấu trúc Permissions

### 🎯 Module Level (Level 0)

| Code | Name | Description |
|------|------|-------------|
| `company_wiki` | Company Wiki Portal | Main wiki module access |

### 📄 Page Level (Level 1)

| Code | Name | Route | Description |
|------|------|-------|-------------|
| `company_wiki_public` | Public Wiki List | `/wiki` | Public wiki list page |
| `company_wiki_detail` | Wiki Post Detail | `/wiki/:slug` | Individual post detail |
| `company_wiki_admin` | Wiki Administration | `/wiki/admin` | Admin CRUD panel |
| `company_wiki_notifications` | Wiki Notifications | Notification bell | In-app notifications |

### ⚡ Action Level (Level 2)

#### Public Page Actions

| Code | Name | Description |
|------|------|-------------|
| `company_wiki_public_view` | View Wiki List | View published posts |
| `company_wiki_public_search` | Search Wiki Posts | Search functionality |
| `company_wiki_public_filter` | Filter by Category | Category filtering |

#### Detail Page Actions

| Code | Name | Description |
|------|------|-------------|
| `company_wiki_detail_view` | View Wiki Post | View full content + PDF |
| `company_wiki_detail_acknowledge` | Acknowledge Post | Mark as acknowledged |
| `company_wiki_detail_download` | Download PDF | Download attachments |
| `company_wiki_detail_share` | Share Post | Copy share link |

#### Admin Actions

| Code | Name | Description |
|------|------|-------------|
| `company_wiki_admin_view` | View All Posts (Admin) | View all posts + drafts |
| `company_wiki_admin_create` | Create Wiki Post | Create new posts |
| `company_wiki_admin_edit` | Edit Wiki Post | Edit existing posts |
| `company_wiki_admin_delete` | Delete Wiki Post | Delete posts |
| `company_wiki_admin_publish` | Publish/Unpublish | Change publication status |
| `company_wiki_admin_upload` | Upload Files | Upload PDF/images |
| `company_wiki_admin_categories` | Manage Categories | CRUD categories |

#### Notification Actions

| Code | Name | Description |
|------|------|-------------|
| `company_wiki_notifications_view` | View Notifications | View notification list |
| `company_wiki_notifications_read` | Mark as Read | Mark as read/unread |
| `company_wiki_notifications_delete` | Delete Notifications | Delete notifications |

---

## 👥 Role Assignments

### 🔑 Super Admin (`super_admin`)

**Full Access** - Tất cả 22 permissions

```sql
✅ Module access
✅ All public page actions (3)
✅ All detail page actions (4)
✅ All admin actions (7)
✅ All notification actions (3)
```

**Use Case**: System administrators, platform owners

---

### 👔 HR Admin (`hr_admin`)

**Full Access** - Tất cả 22 permissions (giống Super Admin)

```sql
✅ Module access
✅ All public page actions (3)
✅ All detail page actions (4)
✅ All admin actions (7)
✅ All notification actions (3)
```

**Use Case**: HR managers, content administrators

---

### 📝 HR Staff (`hr_staff`)

**Limited Access** - 15 permissions (NO admin panel)

```sql
✅ Module access
✅ Public page: view, search, filter
✅ Detail page: view, acknowledge, download, share
✅ Notifications: view, mark read, delete
❌ Admin panel access (DENIED)
❌ Create/Edit/Delete posts (DENIED)
```

**Use Case**: HR employees, staff members

---

### 👤 Regular User (`user`)

**Read-Only Access** - 10 permissions

```sql
✅ Module access
✅ Public page: view, search, filter
✅ Detail page: view, share (read-only)
✅ Notifications: view, mark read
❌ Acknowledge (DENIED)
❌ Download PDF (DENIED)
❌ Delete notifications (DENIED)
❌ Admin panel (DENIED)
```

**Use Case**: General employees, viewers

---

## 🛠️ Implementation

### 1. Database Migration

```powershell
# Apply the permission migration
npx supabase db push

# Or apply specific migration
psql $DATABASE_URL -f supabase/migrations/20251211000001_add_wiki_portal_permissions.sql
```

**File**: `supabase/migrations/20251211000001_add_wiki_portal_permissions.sql`

### 2. Frontend Permission Check

#### Using Hook

```typescript
import { useWikiPermissions } from '@/hooks/useWikiPermissions';

function WikiComponent() {
  const { permissions, isLoading, hasAnyAccess, isAdmin } = useWikiPermissions();

  if (isLoading) return <LoadingSpinner />;
  
  if (!hasAnyAccess) {
    return <AccessDenied />;
  }

  return (
    <div>
      {/* Show admin panel only for admins */}
      {isAdmin && <AdminPanel />}

      {/* Conditional features */}
      {permissions.canCreatePost && <CreatePostButton />}
      {permissions.canAcknowledge && <AcknowledgeButton />}
      {permissions.canDownloadPDF && <DownloadButton />}
    </div>
  );
}
```

#### Check Single Permission

```typescript
import { useWikiPermission } from '@/hooks/useWikiPermissions';

function CreatePostButton() {
  const { hasPermission, isLoading } = useWikiPermission('canCreatePost');

  if (!hasPermission) return null;

  return <Button>Create Post</Button>;
}
```

#### Direct Function Call (Backend/RPC)

```sql
-- Check permission in SQL
SELECT has_wiki_permission(
  'user-uuid-here'::UUID,
  'company_wiki_admin_create'
);
```

### 3. Component Integration Examples

#### Protected Admin Route

```typescript
import { Navigate } from 'react-router-dom';
import { useWikiPermissions } from '@/hooks/useWikiPermissions';

function WikiAdminPage() {
  const { permissions, isLoading } = useWikiPermissions();

  if (isLoading) return <LoadingSpinner />;
  
  if (!permissions.canAccessAdmin) {
    return <Navigate to="/wiki" replace />;
  }

  return <WikiAdminPanel />;
}
```

#### Conditional Actions

```typescript
function WikiDetailPage({ post }) {
  const { permissions } = useWikiPermissions();

  return (
    <div>
      <PostContent post={post} />
      
      {/* Only HR Staff and above can acknowledge */}
      {permissions.canAcknowledge && (
        <AcknowledgeButton postId={post.id} />
      )}

      {/* Only HR Staff and above can download */}
      {permissions.canDownloadPDF && (
        <DownloadButton url={post.pdf_url} />
      )}

      {/* Everyone can share */}
      {permissions.canSharePost && (
        <ShareButton postId={post.id} />
      )}
    </div>
  );
}
```

---

## 🧪 Testing Permissions

### Test Permission Queries

```sql
-- 1. Check all wiki permissions for a user
SELECT
    p.code,
    p.name,
    rp.granted,
    r.code as role_code
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permission_id
LEFT JOIN roles r ON rp.role_id = r.id
LEFT JOIN profiles prof ON prof.role_code = r.code
WHERE prof.id = 'user-uuid-here'
AND p.code LIKE 'company_wiki%'
ORDER BY p.path;

-- 2. Check what roles have admin access
SELECT
    r.code,
    r.name,
    COUNT(p.code) as wiki_permissions_count
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE p.code LIKE 'company_wiki%'
AND rp.granted = true
GROUP BY r.code, r.name
ORDER BY wiki_permissions_count DESC;

-- 3. Test helper function
SELECT has_wiki_permission(
    'user-uuid'::UUID,
    'company_wiki_admin_create'
);
```

### Test in Browser Console

```javascript
// Check current user permissions
const { data, error } = await window.supabase
  .from('role_permissions')
  .select(`
    granted,
    permissions:permission_id (code, name),
    roles:role_id (code, name)
  `)
  .like('permissions.code', 'company_wiki%');

console.table(data);
```

---

## 🔧 Customization

### Add New Permission

```sql
-- 1. Add new permission
INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata)
VALUES (
    'company_wiki_detail_bookmark',
    'Bookmark Post',
    'Save post to bookmarks',
    'company_wiki',
    2, -- Action level
    'company_wiki.detail.bookmark',
    (SELECT id FROM permissions WHERE code = 'company_wiki_detail'),
    jsonb_build_object('ui_order', 5, 'ui_type', 'ACTION', 'action', 'bookmark')
);

-- 2. Grant to specific role
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT
    (SELECT id FROM roles WHERE code = 'hr_staff'),
    (SELECT id FROM permissions WHERE code = 'company_wiki_detail_bookmark'),
    true;
```

### Update Hook

```typescript
// Add to WikiPermissions interface
interface WikiPermissions {
  // ... existing permissions
  canBookmarkPost: boolean; // NEW
}

// Add to mapping in useWikiPermissions
return {
  // ... existing mappings
  canBookmarkPost: permMap.get('company_wiki_detail_bookmark') ?? false,
};
```

### Grant User-Specific Override

```sql
-- Grant user permission (override role)
INSERT INTO user_permissions (user_id, permission_id, granted, granted_by, reason)
VALUES (
    'user-uuid'::UUID,
    (SELECT id FROM permissions WHERE code = 'company_wiki_admin_delete'),
    true, -- Grant access
    auth.uid(), -- Granted by current admin
    'Temporary delete access for cleanup'
);

-- Revoke user permission
INSERT INTO user_permissions (user_id, permission_id, granted, granted_by, reason)
VALUES (
    'user-uuid'::UUID,
    (SELECT id FROM permissions WHERE code = 'company_wiki_admin_create'),
    false, -- Deny access
    auth.uid(),
    'Restricted due to content quality issues'
)
ON CONFLICT (user_id, permission_id) DO UPDATE
SET granted = false, granted_at = NOW(), granted_by = auth.uid();
```

---

## 📚 References

- **Migration File**: `supabase/migrations/20251211000001_add_wiki_portal_permissions.sql`
- **Hook**: `src/hooks/useWikiPermissions.ts`
- **Permission System Guide**: `PERMISSION_SYSTEM_GUIDE.md`
- **Database Function**: `has_wiki_permission(user_id, permission_code)`

---

## ✅ Checklist

- [x] Database migration created (22 permissions total)
- [x] Role assignments configured (4 roles)
- [x] Helper function `has_wiki_permission()` created
- [x] Frontend hook `useWikiPermissions()` created
- [x] Documentation completed

### Post-Migration Tasks

- [ ] Apply migration: `npx supabase db push`
- [ ] Verify permissions in database
- [ ] Test with different user roles
- [ ] Update WikiAdmin component to use permissions
- [ ] Update WikiDetail component to use permissions
- [ ] Add permission checks to WikiList component
- [ ] Test user-specific permission overrides

---

**Last Updated**: 2025-12-11  
**Migration Version**: 20251211000001

# 🔧 Fix Wiki Permissions - Hiển thị đầy đủ trong Phân quyền Nâng cao

## 📋 Vấn đề

Trong sidebar có **2 menu Wiki**:
- **Wiki Công ty** (`/wiki`) - Xem tài liệu
- **Quản lý Wiki** (`/wiki/admin`) - Quản trị Wiki

Nhưng trong **Phân quyền Nâng cao** chỉ hiển thị **1 module "Wiki Công ty"** trong Basic Permissions, không có phân quyền chi tiết theo Pages và Actions.

## ✅ Nguyên nhân

Module `wiki` được hardcode vào `BASIC_MODULES` trong `EnhancedPermissionManagement.tsx`, nên hệ thống hiển thị nó như một module đơn giản (chỉ có View/Add/Edit/Delete).

**Thực tế:** Database đã có đầy đủ **Granular Permission Structure** cho Wiki với:
- **Module**: `company_wiki` (Level 0)
- **Pages** (Level 1): `public`, `detail`, `admin`, `notifications`
- **Actions** (Level 2): `view`, `add`, `edit`, `delete`, `create`, `publish`, `acknowledge`, etc.

## 🛠️ Giải pháp đã áp dụng

### 1. Xóa `wiki` khỏi BASIC_MODULES

**File**: `src/components/EnhancedPermissionManagement.tsx`

```typescript
const BASIC_MODULES = [
  'users',
  'applications',
  // ... other modules
  // 'wiki',  // ❌ REMOVED - has full granular structure as 'company_wiki'
  'vote_show'
];
```

### 2. Thêm label cho `company_wiki`

```typescript
const categoryLabels: Record<string, string> = {
  // ... existing labels
  wiki: 'Wiki Công ty',  // Old basic module (no longer used)
  company_wiki: 'Wiki Công ty',  // ✅ NEW: Granular wiki module from database
};
```

## 🧪 Kiểm tra

### Bước 1: Verify database structure

Chạy script SQL để kiểm tra cấu trúc permissions:

```bash
psql $DATABASE_URL -f verify_wiki_permissions_structure.sql
```

**Kết quả mong đợi:**
- ✅ Module `company_wiki` tồn tại (Level 0)
- ✅ Có 4 pages: `public`, `detail`, `admin`, `notifications` (Level 1)
- ✅ Có 22 actions (Level 2): view, add, edit, delete, create, publish, etc.
- ✅ `will_be_included_in_rpc` = `true` (có cấu trúc 3+ levels)
- ✅ RPC `get_permission_structure()` trả về object `company_wiki` với đầy đủ pages và actions

### Bước 2: Test frontend

1. **Login** với account admin
2. **Navigate** đến `/users` (User Management page)
3. **Click** tab "**Quản lý Role**"
4. **Click** nút **Edit** (icon bút chì) trên một role bất kỳ
5. **Scroll down** đến phần **"Phân quyền nâng cao (Pages & Actions)"**

**Kết quả mong đợi:**

Sẽ thấy module **"Wiki Công ty"** với cấu trúc sau:

```
📊 Wiki Công ty                                    [ ] Bật module (chọn tất cả)
┌────────────────────────────────────────────────────────────────────┐
│ Page / Tab              │ Xem │ Thêm │ Sửa │ Xóa │ Khác            │
├────────────────────────────────────────────────────────────────────┤
│ 📄 Public Wiki List     │  □  │  □   │  □  │  □  │ □ Search        │
│                         │     │      │     │     │ □ Filter        │
├────────────────────────────────────────────────────────────────────┤
│ 📄 Wiki Post Detail     │  □  │  -   │  -  │  -  │ □ Acknowledge   │
│                         │     │      │     │     │ □ Download PDF  │
│                         │     │      │     │     │ □ Share         │
├────────────────────────────────────────────────────────────────────┤
│ 📄 Wiki Administration  │  □  │  □   │  □  │  □  │ □ Create        │
│                         │     │      │     │     │ □ Publish       │
│                         │     │      │     │     │ □ Upload Files  │
│                         │     │      │     │     │ □ Manage Cats   │
├────────────────────────────────────────────────────────────────────┤
│ 📄 Wiki Notifications   │  □  │  -   │  -  │  □  │ □ Mark as Read  │
└────────────────────────────────────────────────────────────────────┘
```

### Bước 3: Test phân quyền hoạt động

1. **Uncheck** tất cả wiki permissions cho role `hr_staff`
2. **Click** "Lưu thay đổi"
3. **Login** với account có role `hr_staff`
4. **Kiểm tra**: Menu "Wiki Công ty" và "Quản lý Wiki" sẽ **BIẾN MẤT** trong sidebar

5. **Quay lại admin account**
6. **Check** lại các permissions cho `hr_staff`:
   - ✅ `company_wiki` (Module)
   - ✅ `company_wiki_public_view`
   - ✅ `company_wiki_detail_view`
   - ❌ `company_wiki_admin_view` (không cho phép)
7. **Save** và **login lại** với `hr_staff`
8. **Kiểm tra**: 
   - ✅ Menu "Wiki Công ty" **HIỆN** (vì có `public_view`)
   - ❌ Menu "Quản lý Wiki" **ẨN** (vì không có `admin_view`)

## 📊 Mapping Pages to Sidebar

| Sidebar Menu        | Route         | Required Permission         |
|---------------------|---------------|-----------------------------|
| Wiki Công ty        | `/wiki`       | `company_wiki_public_view`  |
| Quản lý Wiki        | `/wiki/admin` | `company_wiki_admin_view`   |

**Note**: Kiểm tra logic trong `ImprovedAppSidebar.tsx`:

```typescript
{
  title: "Wiki Công ty",
  url: "/wiki",
  permissionCheck: "canAccessWiki",  // Maps to company_wiki_public_view
},
{
  title: "Quản lý Wiki",
  url: "/wiki/admin",
  permissionCheck: "canAccessWikiAdmin",  // Maps to company_wiki_admin_view
}
```

## 🔍 Troubleshooting

### Vẫn không thấy Wiki trong Granular Permissions?

**Check 1**: Console logs khi mở Edit Role dialog

```javascript
// Should see:
✅ Loaded dynamic permission structure from database: {
  "company_wiki": {
    "code": "company_wiki",
    "label": "Company Wiki Portal",
    "pages": {
      "public": { ... },
      "detail": { ... },
      "admin": { ... },
      "notifications": { ... }
    }
  }
}
```

**Check 2**: Database RPC

```sql
SELECT get_permission_structure()->'company_wiki';
```

Should return non-null JSONB object.

**Check 3**: Permissions table

```sql
SELECT COUNT(*) 
FROM permissions 
WHERE path LIKE 'company_wiki.%.%' 
AND is_active = true;
```

Should return > 0 (at least some 3-level permissions).

### Wiki vẫn hiện trong Basic Permissions?

**Clear browser cache:**
```bash
Ctrl + Shift + Delete → Clear cached images and files
```

**Hard reload:**
```bash
Ctrl + Shift + R
```

## 📚 Files Changed

- ✅ `src/components/EnhancedPermissionManagement.tsx`
  - Removed `'wiki'` from `BASIC_MODULES`
  - Added `company_wiki: 'Wiki Công ty'` to `categoryLabels`

## 🎯 Expected Result

Sau khi fix:
- ❌ **Basic Permissions table**: Không còn "Wiki Công ty" 
- ✅ **Granular Permissions section**: Hiện module "Wiki Công ty" với đầy đủ 4 pages và 22 actions
- ✅ **Sidebar logic**: Hoạt động dựa trên granular permissions (`canAccessWiki`, `canAccessWikiAdmin`)

## ✨ Next Steps

Nếu cần customize thêm permissions cho Wiki:
1. Thêm permissions vào migration (level 2)
2. Update `useWikiPermissions.ts` hook
3. RPC `get_permission_structure()` sẽ tự động pick up
4. UI sẽ tự động hiển thị permissions mới

**No hardcoding required!** 🎉

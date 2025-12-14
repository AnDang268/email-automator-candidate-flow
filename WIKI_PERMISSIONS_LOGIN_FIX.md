# 🔧 Fix: Phân quyền Wiki & Login Redirect Logic

## 📌 Vấn đề

### 1. Wiki menu hiển thị dù không có permission
- Sidebar hiển thị "Wiki" và "Quản lý Wiki" cho tất cả user
- Không check `company_wiki.view` permission
- Không check `company_wiki.delete` permission cho Wiki Admin

### 2. Login redirect sai
- Login bình thường redirect về `/wiki` thay vì dashboard `/`
- Login từ trang wiki không quay lại wiki page
- ProtectedRoute không truyền `from` location khi redirect

## ✅ Giải pháp

### 1. Fix Wiki Permissions trong Sidebar
**File**: `src/components/OperaStyleSidebar.tsx`

```typescript
// Thêm useWikiPermissions hook
import { useWikiPermissions } from '@/hooks/useWikiPermissions';

// Sử dụng trong component
const { hasPermission } = useWikiPermissions();

// Wiki menu - check view permission
{
  id: 'wiki',
  label: 'Wiki',
  icon: BookOpen,
  path: '/wiki',
  adminOnly: false,
  customCheck: () => hasPermission('view'), // ✅ NEW: Check permission
},

// Wiki Admin menu - check delete permission
{
  id: 'wiki-admin',
  label: 'Quản lý Wiki',
  icon: Settings,
  path: '/wiki/admin',
  adminOnly: true,
  customCheck: () => hasPermission('delete'), // ✅ NEW: Check admin permission
}
```

**Kết quả**:
- User không có `company_wiki.view` → Wiki menu HIDDEN
- User không có `company_wiki.delete` → Wiki Admin HIDDEN

### 2. Fix Login Redirect Logic
**File 1**: `src/pages/Auth.tsx`

```typescript
// ❌ TRƯỚC: Default redirect về /wiki
const from = (location.state as any)?.from?.pathname || '/wiki';

// ✅ SAU: Default redirect về dashboard /
const from = (location.state as any)?.from?.pathname || '/';
```

**File 2**: `src/components/ProtectedRoute.tsx`

```typescript
// Thêm useLocation import
import { Navigate, useLocation } from "react-router-dom";

// Sử dụng location trong component
const location = useLocation();

// ❌ TRƯỚC: Không truyền from location
if (!user) {
  return <Navigate to="/auth" replace />;
}

// ✅ SAU: Truyền current location
if (!user) {
  return <Navigate to="/auth" state={{ from: location }} replace />;
}
```

**File 3**: `src/pages/Wiki/WikiDetail.tsx`

```typescript
// ❌ TRƯỚC: Link không có state
<Link to="/auth" className="...">Đăng nhập</Link>

// ✅ SAU: Truyền wiki page để redirect back
<Link 
  to="/auth" 
  state={{ from: { pathname: `/wiki/${slug}` } }}
  className="..."
>
  Đăng nhập
</Link>
```

**Kết quả**:
- Login bình thường → redirect về `/` (Dashboard HR)
- Login từ Wiki page → redirect về Wiki page đó
- Login từ protected route → redirect về trang yêu cầu

## 🧪 Testing

### Test 1: Wiki Permissions
```bash
# Run SQL script
psql <connection-string> -f verify-wiki-permissions.sql

# Check sidebar visibility:
# - User với company_wiki.view = false → Wiki HIDDEN
# - User với company_wiki.delete = false → Wiki Admin HIDDEN
```

### Test 2: Login Redirect
```bash
# Test case 1: Login bình thường
1. Logout
2. Truy cập /auth trực tiếp
3. Login
4. ✅ Expect: Redirect về / (Dashboard)

# Test case 2: Login từ Wiki
1. Logout
2. Truy cập /wiki/some-post
3. Click "Đăng nhập"
4. Login
5. ✅ Expect: Redirect về /wiki/some-post

# Test case 3: Protected route
1. Logout
2. Truy cập /users (protected)
3. Auto redirect to /auth
4. Login
5. ✅ Expect: Redirect về /users
```

## 📊 Database Permissions

Permissions được lưu trong table `roles`:

```sql
SELECT 
  role_name,
  permissions->'company_wiki'->>'view' as view,
  permissions->'company_wiki'->>'delete' as admin
FROM roles;
```

**Mapping**:
- `company_wiki.view = true` → Wiki menu visible
- `company_wiki.delete = true` → Wiki Admin menu visible
- Các permission khác (add, edit) không ảnh hưởng sidebar

## 🎯 Files Changed

1. ✅ `src/components/OperaStyleSidebar.tsx` - Add permission checks
2. ✅ `src/pages/Auth.tsx` - Change default redirect
3. ✅ `src/components/ProtectedRoute.tsx` - Pass location state
4. ✅ `src/pages/Wiki/WikiDetail.tsx` - Pass location to auth link
5. ✅ `verify-wiki-permissions.sql` - Testing script

## 🚀 Deployment

```bash
# No database migration needed (permissions already exist)
# Just deploy frontend changes:
git add .
git commit -m "fix: Wiki permissions & login redirect logic"
git push
```

## 📝 Notes

- Wiki pages (`/wiki`, `/wiki/:slug`) vẫn là PUBLIC (không cần login)
- Chỉ sidebar visibility được control bởi permissions
- Login redirect logic dựa trên `location.state.from`
- Fallback về `/` nếu không có `from` state (bình thường)

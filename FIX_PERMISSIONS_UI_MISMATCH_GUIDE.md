# ⚠️ VẤN ĐỀ HIỆN TẠI VÀ CÁCH KHẮC PHỤC

## 🔍 Vấn Đề User Báo Cáo

### 1. ❌ Migrations & System Debug vẫn hiển thị trên UI
**Nguyên nhân:** Migration **CHƯA được deploy** lên Supabase production database.

**Giải pháp:** Chạy migration lên production (xem phần Deploy Migration bên dưới)

### 2. ❌ Chưa có nút Import và Tạo mới Candidate
**Nguyên nhân:** Dashboard **CHƯA có permission checks** cho các buttons.

**Giải pháp:** Thêm permission checks vào Dashboard.tsx (code ở bên dưới)

---

## 🚀 CÁCH 1: Deploy Migration Lên Production

### Option A: Dùng Supabase Dashboard (Khuyến nghị cho người không quen CLI)

1. Vào **Supabase Dashboard** → Chọn project
2. Vào **SQL Editor** (sidebar bên trái)
3. Click **New Query**
4. Copy toàn bộ nội dung file `supabase/migrations/20251217010000_fix_permissions_ui_mismatch.sql`
5. Paste vào SQL Editor
6. Click **RUN** (hoặc Ctrl + Enter)
7. Đợi cho đến khi thấy thông báo thành công

**Kết quả mong đợi:**
```
✅ Migrations và System Debug modules deleted completely
✅ Employees module added to Quản trị sidebar
✅ Candidates action permissions ensured (add, import, edit, delete)
✅ All permissions granted to super_admin
✅ Cleanup completed
✅ MIGRATION COMPLETED SUCCESSFULLY
```

### Option B: Dùng Supabase CLI

```bash
# 1. Login to Supabase
npx supabase login

# 2. Link to production project
npx supabase link --project-ref <YOUR_PROJECT_REF>

# 3. Push migration
npx supabase db push
```

### Verify Migration Đã Chạy

Chạy query này trong SQL Editor:

```sql
-- Kiểm tra Migrations & System Debug đã xóa
SELECT COUNT(*) as migrations_count FROM permissions
WHERE module IN ('migrations', 'system_debug');
-- Expected: 0

-- Kiểm tra Employees có menu_url
SELECT code, metadata->>'menu_url' as menu_url, metadata->>'menu_group' as menu_group
FROM permissions
WHERE code = 'employees' AND level = 0;
-- Expected: 1 row | /employees | Quản trị

-- Kiểm tra Candidates actions
SELECT code, name, level
FROM permissions
WHERE code IN ('candidates_add', 'candidates_import')
ORDER BY code;
-- Expected: 2 rows
```

---

## 💻 CÁCH 2: Thêm Permission Checks Vào Dashboard

Dashboard hiện tại **chưa có permission checks** cho buttons Import và Create.

### File cần sửa: `src/pages/Dashboard.tsx`

Tìm dòng này (khoảng dòng 68):

```typescript
const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
```

**THÊM usePermissions hook:**

```typescript
const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // ⬇️ THÊM DÒNG NÀY
  const { can } = usePermissions();
```

### Tìm phần render buttons (khoảng dòng 606-612):

**TRƯỚC (không có permission check):**
```typescript
<HeaderActionButton
  icon={Upload}
  onClick={() => setShowImportDialog(true)}
>
  Import CV
</HeaderActionButton>
```

**SAU (có permission check):**
```typescript
{can.importCandidates() && (
  <HeaderActionButton
    icon={Upload}
    onClick={() => setShowImportDialog(true)}
  >
    Import CV
  </HeaderActionButton>
)}
```

### Tìm button "Thêm ứng viên đầu tiên" (khoảng dòng 774):

**TRƯỚC:**
```typescript
<Button onClick={() => setShowAddDialog(true)}>
  <UserPlus className="mr-2 h-4 w-4" />
  Thêm ứng viên đầu tiên
</Button>
```

**SAU:**
```typescript
{can.addCandidate() && (
  <Button onClick={() => setShowAddDialog(true)}>
    <UserPlus className="mr-2 h-4 w-4" />
    Thêm ứng viên đầu tiên
  </Button>
)}
```

### Tìm button "Thêm ứng viên vào Talent Pool" (khoảng dòng 909):

**TRƯỚC:**
```typescript
<Button onClick={() => setShowAddDialog(true)}>
  <UserPlus className="mr-2 h-4 w-4" />
  Thêm ứng viên vào Talent Pool
</Button>
```

**SAU:**
```typescript
{can.addCandidate() && (
  <Button onClick={() => setShowAddDialog(true)}>
    <UserPlus className="mr-2 h-4 w-4" />
    Thêm ứng viên vào Talent Pool
  </Button>
)}
```

---

## 🎯 TÓM TẮT NHỮNG GÌ CẦN LÀM

### Bước 1: Deploy Migration (BẮT BUỘC)
- Vào Supabase Dashboard → SQL Editor
- Copy/paste file `20251217010000_fix_permissions_ui_mismatch.sql`
- Run migration
- Verify bằng queries ở trên

### Bước 2: Thêm Permission Checks (QUAN TRỌNG)
- Sửa file `src/pages/Dashboard.tsx`
- Thêm `const { can } = usePermissions();`
- Wrap buttons với `{can.importCandidates() && (...)}`
- Wrap buttons với `{can.addCandidate() && (...)}`

### Bước 3: Test
1. **Logout** và **Login** lại
2. Kiểm tra **Sidebar**:
   - ✅ Employees hiển thị trong Quản trị
   - ✅ Migrations KHÔNG hiển thị
   - ✅ System Debug KHÔNG hiển thị

3. Kiểm tra **Màn hình Phân quyền**:
   - ✅ Migrations KHÔNG hiển thị
   - ✅ System Debug KHÔNG hiển thị
   - ✅ Employees có 4 actions (Xem, Thêm, Sửa, Xóa)
   - ✅ Candidates có Import và Add

4. Kiểm tra **Candidates Page**:
   - ✅ Nếu có permission `candidates_add` → Button "Thêm ứng viên" hiển thị
   - ✅ Nếu có permission `candidates_import` → Button "Import CV" hiển thị
   - ✅ Nếu KHÔNG có permission → Buttons ẨN

---

## ⚡ QUICK FIX - Nếu Muốn Test Nhanh

Nếu bạn muốn test nhanh để xem permissions có hoạt động không:

### 1. Grant permissions tạm cho user của bạn:

```sql
-- Get your user_id
SELECT id, email, role_code FROM profiles WHERE email = '<YOUR_EMAIL>';

-- Grant candidates_import permission
INSERT INTO user_permissions (user_id, permission_id, granted)
SELECT
  '<YOUR_USER_ID>',
  p.id,
  true
FROM permissions p
WHERE p.code = 'candidates_import'
ON CONFLICT (user_id, permission_id) DO UPDATE SET granted = true;

-- Grant candidates_add permission
INSERT INTO user_permissions (user_id, permission_id, granted)
SELECT
  '<YOUR_USER_ID>',
  p.id,
  true
FROM permissions p
WHERE p.code = 'candidates_add'
ON CONFLICT (user_id, permission_id) DO UPDATE SET granted = true;
```

### 2. Refresh trang và test

---

## 📋 CHECKLIST

- [ ] Deploy migration `20251217010000_fix_permissions_ui_mismatch.sql` lên production
- [ ] Verify migration đã chạy thành công (run verification queries)
- [ ] Thêm `const { can } = usePermissions();` vào Dashboard
- [ ] Wrap button "Import CV" với `{can.importCandidates() && (...)}`
- [ ] Wrap buttons "Thêm ứng viên" với `{can.addCandidate() && (...)}`
- [ ] Test logout/login
- [ ] Kiểm tra Sidebar (Employees hiển thị, Migrations/System Debug ẩn)
- [ ] Kiểm tra màn hình Phân quyền (Migrations/System Debug không hiển thị)
- [ ] Kiểm tra buttons trong Candidates page (hiện/ẩn theo permissions)

---

## 🔧 Nếu Vẫn Không Hoạt Động

1. **Clear browser cache**: Ctrl + Shift + Delete
2. **Hard refresh**: Ctrl + F5
3. **Logout và Login lại**
4. **Check console errors**: F12 → Console tab
5. **Verify migration đã chạy**: Run verification queries ở trên

---

## 📞 Support

Nếu gặp lỗi khi deploy migration, gửi cho tôi:
1. Screenshot error message từ SQL Editor
2. Kết quả của verification queries

Nếu buttons vẫn không hiển thị, gửi cho tôi:
1. Screenshot console (F12)
2. Kết quả của query:
   ```sql
   SELECT p.code, p.name, rp.granted
   FROM role_permissions rp
   JOIN permissions p ON p.id = rp.permission_id
   JOIN roles r ON r.id = rp.role_id
   WHERE r.code = 'super_admin'
   AND p.code IN ('candidates_add', 'candidates_import');
   ```

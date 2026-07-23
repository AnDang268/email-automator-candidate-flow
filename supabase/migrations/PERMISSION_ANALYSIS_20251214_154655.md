# ��� Phân tích Hệ thống Phân quyền - Root Cause Analysis

## ❌ Vấn đề: "Đang tải cấu trúc phân quyền..." loading mãi

### ��� Lỗi 1: Mâu thuẫn logic `defaultCategories` vs `BASIC_MODULES`

**Line 240-250**: `wiki` được mark là "with granular permissions"
**Line 330**: `wiki` lại nằm trong `BASIC_MODULES` (không granular)

→ **Conflict!** Một module không thể vừa basic vừa granular.

### ��� Lỗi 2: `company_wiki` vs `wiki` naming mismatch

- **Database**: Permission code `company_wiki`
- **RPC output**: `{ company_wiki: {...} }`
- **Frontend BASIC_MODULES**: Có `'wiki'` (không match!)

→ RPC trả về `company_wiki` nhưng code không recognize!

### ��� Lỗi 3: RPC migration chưa deploy

Migration `20251214000000_fix_get_permission_structure_rpc.sql` chưa chạy trên production.

→ `granularPermissionStructure` = `{}` (empty)
→ `isStructureLoaded` = false
→ UI stuck ở "Đang tải..."

### ��� Lỗi 4: Không có fallback khi RPC fail

Nếu RPC không trả về data, code không có plan B → UI break.

## ✅ Giải pháp

### 1. Tách rõ BASIC vs GRANULAR (Ngắn hạn - 15 phút)

```typescript
const BASIC_ONLY_MODULES = [
  "users",
  "email_logs",
  "email_automation",
  "reports",
  "talent_pool",
  "system",
  "migrations",
  "system_debug",
];

const KNOWN_GRANULAR_MODULES = [
  "candidates",
  "vote_show",
  "applications",
  "email_templates",
  "assets",
  "contracts",
  "analytics",
  "calendar",
  "network",
  "user_resources",
  "evaluation",
  "routing_templates",
  "master_data",
  // company_wiki sẽ load từ RPC
];
```

### 2. Fix naming: Xóa `wiki`, chỉ giữ `company_wiki`

```typescript
const categoryLabels: Record<string, string> = {
  // ... other labels
  company_wiki: "Wiki Công ty", // ✅ Match DB
  // wiki: 'Wiki Công ty',  // ❌ Remove - không tồn tại trong DB
};
```

### 3. Thêm fallback cho granularCategories

```typescript
const granularCategories = useMemo(() => {
  const fromRPC = permissionCategories.filter(
    (cat) => granularPermissionStructure[cat.key],
  );

  // Fallback if RPC hasn't loaded
  if (fromRPC.length === 0) {
    console.warn("⚠️ RPC chưa load, dùng fallback list");
    return permissionCategories.filter((cat) =>
      KNOWN_GRANULAR_MODULES.includes(cat.key),
    );
  }

  return fromRPC;
}, [permissionCategories, granularPermissionStructure]);
```

### 4. Deploy migration ASAP

```bash
npx supabase db push
```

## ��� Action Items

**Priority 1** (Làm ngay - 30 phút):

- [ ] Deploy migration 20251214000000_fix_get_permission_structure_rpc.sql
- [ ] Verify RPC trả về `company_wiki` qua browser console
- [ ] Test UI hiển thị Wiki granular permissions

**Priority 2** (Sau khi P1 done - 1 giờ):

- [ ] Refactor: Tách BASIC_ONLY_MODULES vs KNOWN_GRANULAR_MODULES
- [ ] Remove `wiki` key khỏi categoryLabels
- [ ] Thêm fallback logic cho granularCategories

**Priority 3** (Long-term - 2-4 giờ):

- [ ] Tự động generate categoryLabels từ DB
- [ ] Health check cho RPC function
- [ ] Unit tests cho permission logic

## ��� Expected Result

**Sau khi fix xong**:

1. ✅ "Đang tải cấu trúc phân quyền..." → Load thành công trong < 2s
2. ✅ Hiển thị module "Wiki Công ty" với 4 pages (public/detail/admin/notifications)
3. ✅ 22 actions hiển thị đúng cho từng page
4. ✅ Sidebar menu hoạt động dựa trên granular permissions

**Console logs mong đợi**:

```
��� Loading permission structure from RPC...
��� RPC returned data: { company_wiki: {...}, candidates: {...}, ... }
��� Number of modules: 8
✅ Loaded dynamic permission structure from database
��� Modules found: company_wiki, candidates, vote_show, ...
```

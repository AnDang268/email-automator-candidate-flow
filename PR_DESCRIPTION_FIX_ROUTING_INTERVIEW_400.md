# PR: Fix 400 Bad Request và vấn đề chỉ hiển thị 1 người phỏng vấn trong Routing Template Management

## 🐛 Bug Description

**Issue 1: Lỗi 400 Bad Request**
```
PATCH https://gfsokdunlgahmjdarwaf.supabase.co/rest/v1/interview_routing_rules?id=eq.xxx 400 (Bad Request)
```
Xảy ra khi lưu thay đổi interview round trong routing template.

**Issue 2: Chỉ hiển thị 1 người phỏng vấn**
UI chỉ hiển thị "Người phỏng vấn được phép (0/1)" mặc dù database có 8 người là interviewer.

## 🔍 Root Causes

### Cause 1: Interface TypeScript thiếu fields
Interface `InterviewRound` trong `EditRoutingTemplateDialog.tsx` thiếu 2 trường:
- `assigned_interviewer_ids?: string[]` - Danh sách ID người phỏng vấn được phép
- `auto_select_from_pool?: boolean` - Flag tự động chọn từ pool

**Impact:** Khi update rounds → gửi dữ liệu không đầy đủ → 400 Bad Request

### Cause 2: Component filter theo department quá hẹp
`InterviewerMultiSelect` component mặc định chỉ load interviewer từ department của template.
- Template có department_id = 4 (Marketing)
- Chỉ có 1 người trong Marketing department (Phạm Võ Thanh Duy)
- 7 người còn lại thuộc IT, HR, Accounting departments → bị filter ra

**Impact:** Không thể chọn đủ người phỏng vấn cho routing template

## ✅ Changes Made

### 1. Fix TypeScript Interface
**File:** `src/components/routing-templates/EditRoutingTemplateDialog.tsx`

```typescript
interface InterviewRound {
  // ... existing fields
  assigned_interviewer_ids?: string[];  // ✨ ADDED
  auto_select_from_pool?: boolean;     // ✨ ADDED
}
```

### 2. Load All Interviewers Regardless of Department
**File:** `src/components/routing-templates/InterviewerMultiSelect.tsx`

- Added `loadAllDepartments?: boolean` prop
- When `loadAllDepartments = true` → Ignore department filter, load ALL interviewers
- Added detailed console logging for debugging

**File:** `src/components/routing-templates/InterviewRoundForm.tsx`

```typescript
<InterviewerMultiSelect
  selectedInterviewerIds={formData.assigned_interviewer_ids || []}
  onChange={(ids) => setFormData({ ...formData, assigned_interviewer_ids: ids })}
  departmentId={departmentId}
  loadAllDepartments={true}  // ✨ ADDED - Load all interviewers
/>
```

**Rationale:** Routing templates may need interviewers from multiple departments. Filtering by a single department is too restrictive.

### 3. Improved Error Handling
- Detailed `console.log` in `loadRounds()`
- Detailed `console.log` in `handleAddRound()`
- Display specific error messages in toast notifications

### 4. Added Documentation
- `APPLY_MIGRATION_MANUAL.md` - Guide to apply migration via Supabase Dashboard
- `FIX_INTERVIEWER_ISSUES.md` - Troubleshooting guide for interviewer issues
- `ADD_INTERVIEWERS.sql` - SQL queries to add/manage interviewers

## 📦 Commits

1. `0bcd2d3` - fix: Add missing fields to InterviewRound interface and improve error handling
2. `5a1edcf` - docs: Add PR description for routing interview rounds fix
3. `f4fdff0` - docs: Add migration guide and interviewer troubleshooting docs
4. `059124b` - docs: Add SQL guide to add more interviewers to system
5. `e516469` - feat: Load all interviewers regardless of department in routing templates

## 🧪 Test Plan

### Prerequisites:
- [ ] Migration must be applied first (see `APPLY_MIGRATION_MANUAL.md`)
  ```sql
  ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS assigned_interviewer_ids UUID[] DEFAULT '{}';

  ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS auto_select_from_pool BOOLEAN DEFAULT true;
  ```
- [ ] Verify migration: Should see 2 new columns in `interview_routing_rules` table

### Test Steps:
1. **Reload trang** (Ctrl+Shift+R để clear cache)
2. Vào trang **Quản lý Routing Templates**
3. Chọn một template và click **Sửa**
4. Chuyển sang tab **Vòng phỏng vấn**
5. Click **Sửa** trên một round hiện có
6. **Verify Issue 2 Fixed:** Thấy "Người phỏng vấn được phép (0/8)" thay vì (0/1)
7. **Verify:** Thấy danh sách đầy đủ 8 người:
   - Phạm Võ Thanh Duy (Marketing)
   - Hoài Thu (Kế Toán Trưởng)
   - Trần Thúy Ngọc (HR)
   - Ban Giám đốc (CEO)
   - Đặng Hoàng Ân (IT)
   - + 3 người khác
8. Chọn một vài người phỏng vấn
9. Click **Cập nhật**
10. **Verify Issue 1 Fixed:** Không có lỗi 400, toast hiển thị "Đã cập nhật vòng phỏng vấn"
11. Reload page, click Sửa round lại
12. **Verify:** Danh sách người phỏng vấn đã được lưu đúng (các checkbox được check)

### Debug (Optional):
Mở **F12 Console** để xem logs:
```
[InterviewerMultiSelect] Loading ALL interviewers (ignoring department filter)
[InterviewerMultiSelect] Loaded interviewers: 8
[EditRoutingTemplateDialog] Updating round: xxx
[EditRoutingTemplateDialog] Update data: { ... }
[EditRoutingTemplateDialog] Update successful
```

## 🎯 Benefits

- ✅ Fix 400 Bad Request error khi update routing rules
- ✅ Hiển thị đầy đủ 8 người phỏng vấn từ TẤT CẢ departments
- ✅ Có thể chọn người phỏng vấn từ bất kỳ department nào cho routing template
- ✅ Người phỏng vấn được load và lưu đúng
- ✅ Dễ debug hơn với chi tiết error logs
- ✅ Type safety được đảm bảo
- ✅ Documentation đầy đủ cho troubleshooting

## 📝 Related Files

- Migration: `supabase/migrations/20251115000000_add_interviewer_pool_to_routing_rules.sql`
- Components:
  - `src/components/routing-templates/EditRoutingTemplateDialog.tsx`
  - `src/components/routing-templates/InterviewRoundForm.tsx`
  - `src/components/routing-templates/InterviewerMultiSelect.tsx`
- Service: `src/services/routingTemplateService.ts`
- Documentation:
  - `APPLY_MIGRATION_MANUAL.md`
  - `FIX_INTERVIEWER_ISSUES.md`
  - `ADD_INTERVIEWERS.sql`

## 🚀 Branch

`claude/fix-interview-routing-patch-01GpSUhyfMHbZU885Vtu2fnV`

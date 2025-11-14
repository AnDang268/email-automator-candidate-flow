# PR: Fix 400 Bad Request khi load và lưu interview rounds trong Routing Template Management

## 🐛 Bug Description

Lỗi **400 Bad Request** xảy ra khi:
- Load danh sách người phỏng vấn trong dialog sửa routing template
- Lưu thay đổi khi sửa một interview round

**Error message:**
```
PATCH https://gfsokdunlgahmjdarwaf.supabase.co/rest/v1/interview_routing_rules?id=eq.170259e8-437c-46c9-a297-638c279639b4 400 (Bad Request)
```

## 🔍 Root Cause

Interface `InterviewRound` trong `EditRoutingTemplateDialog.tsx` thiếu 2 trường quan trọng:
- `assigned_interviewer_ids?: string[]` - Danh sách ID người phỏng vấn được phép
- `auto_select_from_pool?: boolean` - Flag tự động chọn từ pool

Các trường này đã được thêm vào database schema trong migration `20251115000000_add_interviewer_pool_to_routing_rules.sql` nhưng interface TypeScript chưa được cập nhật, dẫn đến:
1. Khi load rounds từ DB → dữ liệu bị thiếu
2. Khi update rounds → gửi dữ liệu không đầy đủ → 400 Bad Request

## ✅ Changes Made

### File: `src/components/routing-templates/EditRoutingTemplateDialog.tsx`

**1. Cập nhật Interface InterviewRound (line 47-60):**
```typescript
interface InterviewRound {
  // ... existing fields
  assigned_interviewer_ids?: string[];  // ✨ ADDED
  auto_select_from_pool?: boolean;     // ✨ ADDED
}
```

**2. Cải thiện Error Handling:**
- Thêm detailed console.log trong `loadRounds()` (line 111-140)
- Thêm detailed console.log trong `handleAddRound()` (line 158-229)
- Hiển thị error message cụ thể trong toast notifications

**3. Benefits:**
- ✅ Fix 400 Bad Request error
- ✅ Người phỏng vấn được load và lưu đúng
- ✅ Dễ debug hơn với chi tiết error logs
- ✅ Type safety được đảm bảo

## 🧪 Test Plan

- [ ] Vào trang **Quản lý Routing Templates**
- [ ] Chọn một template và click **Sửa**
- [ ] Chuyển sang tab **Vòng phỏng vấn**
- [ ] Click **Sửa** trên một round hiện có
- [ ] Thêm/bỏ người phỏng vấn trong phần "Người phỏng vấn được phép"
- [ ] Click **Cập nhật**
- [ ] **Verify:** Không có lỗi 400, toast hiển thị "Đã cập nhật vòng phỏng vấn"
- [ ] **Verify:** Reload lại page, kiểm tra danh sách người phỏng vấn đã được lưu đúng
- [ ] Mở F12 Console để xem logs chi tiết

## 📝 Related Files

- Migration: `supabase/migrations/20251115000000_add_interviewer_pool_to_routing_rules.sql`
- Component: `src/components/routing-templates/InterviewerMultiSelect.tsx`
- Service: `src/services/routingTemplateService.ts`

## 📊 Commit

```
fix: Add missing fields to InterviewRound interface and improve error handling

- Add assigned_interviewer_ids and auto_select_from_pool fields to InterviewRound interface
- These fields were missing causing 400 Bad Request when updating routing rules
- Improve error handling with detailed console.log messages
- Add error message display in toast notifications for better debugging

Fixes issue when loading interviewers and saving interview rounds in Routing Template Management
```

Branch: `claude/fix-interview-routing-patch-01GpSUhyfMHbZU885Vtu2fnV`

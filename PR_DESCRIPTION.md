# Fix Email Auto-Send and Permission Loading Errors

## 📋 Tóm Tắt

PR này sửa 4 lỗi quan trọng:
1. ✅ **Email auto-send**: Emails stuck trong "Chờ gửi" status
2. ✅ **Permission loading**: Lỗi "Không thể tải danh sách quyền có nhãn"
3. ✅ **Vote show checkboxes**: Chỉ tick được ô đầu tiên
4. ✅ **Scheduled email save**: Lỗi RLS policy khi lưu email đã lên lịch

## 🐛 Issues Fixed

### 1. Email Auto-Send Issue
**Vấn đề**: Scheduled emails bị stuck trong status "Chờ gửi" (PENDING) và không tự động gửi.

**Root Cause**:
- Worker query không handle được emails có `retry_count = NULL`
- Query `.lt('retry_count', 3)` sẽ skip NULL values

**Giải pháp**:
- Tạo RPC functions trong database để handle NULL retry_count
- `get_due_scheduled_emails()` - Query với điều kiện: `(retry_count IS NULL OR retry_count < max_retries)`
- `update_email_send_status()` - Update status sau khi send

### 2. Permission Loading Error
**Vấn đề**: User Management page báo lỗi "Không thể tải danh sách quyền có nhãn"

**Root Cause**:
- Frontend gọi RPC functions không tồn tại:
  - `get_user_permission_overrides()`
  - `get_all_permissions_list()`

**Giải pháp**:
- Tạo đầy đủ 10 RPC functions trong `APPLY_FIXES.sql`:
  - `get_user_permission_overrides()` - List overrides
  - `get_all_permissions_list()` - List all permissions
  - `grant_user_permission()` - Grant/revoke
  - `remove_user_permission_override()` - Remove override
  - `get_user_permissions_with_override()` - Merged permissions
  - `bulk_grant_user_permissions()` - Bulk operations
  - `get_permission_ui_config()` - UI config
  - `set_nested_jsonb_value()` - Helper function

### 3. Vote Show Checkbox Issue
**Vấn đề**:
- Chỉ tick được checkbox đầu tiên
- Các checkbox còn lại không respond
- Thay đổi không persist trong UI

**Root Cause**:
- Inline ref callbacks tạo ra React re-render issues
- Ref callbacks được recreate mỗi lần render, breaking checkbox state

**Giải pháp**:
- Tạo reusable `IndeterminateCheckbox` component với `useRef` + `useEffect`
- Replace tất cả inline ref callbacks
- Stable `setNestedPermission` với `useCallback`

### 4. Scheduled Email Save Issue (NEW)
**Vấn đề**: Không lưu được scheduled email, báo lỗi 403 Forbidden - RLS policy violation

**Root Cause**:
- RLS policy yêu cầu `notification_type = 'SCHEDULED_CANDIDATE_EMAIL'`
- Service insert không có field `notification_type`
- Database block insert operation

**Giải pháp**:
- Thêm `notification_type: 'SCHEDULED_CANDIDATE_EMAIL'` vào `insertData`
- File: `src/services/scheduledEmailService.ts` line 102

## 📁 Files Changed

### Created:
- `APPLY_FIXES.sql` - SQL script tạo tất cả RPC functions cần thiết
- `FIX_INSTRUCTIONS.md` - Hướng dẫn deployment chi tiết

### Modified:
- `src/components/EnhancedPermissionManagement.tsx`
  - Added `IndeterminateCheckbox` component
  - Replaced inline ref callbacks
  - Stable `setNestedPermission` with `useCallback`
- `src/services/scheduledEmailService.ts`
  - Added `notification_type` field to scheduled email inserts
  - Fixes RLS policy violation

## 🚀 Deployment Steps

### Bước 1: Merge PR này

### Bước 2: Chạy SQL Script (QUAN TRỌNG!)
1. Mở [Supabase SQL Editor](https://supabase.com/dashboard)
2. Copy toàn bộ nội dung file `APPLY_FIXES.sql`
3. Paste vào SQL Editor
4. Click **Run** (hoặc Ctrl+Enter)

### Bước 3: Verify
Sau khi chạy SQL, bạn sẽ thấy:
```
✅ ALL FIXES APPLIED SUCCESSFULLY!
```

### Bước 4: Test
1. Refresh browser
2. **HR Management** → Check emails auto-send ✅
3. **User Management** → Check permissions load ✅
4. **Vote Show** → Check tất cả checkboxes work ✅
5. **Schedule Email** → Check có thể lưu scheduled email ✅

## 🧪 Testing

### Test Email Auto-Send
```sql
-- Check for stuck emails
SELECT COUNT(*) FROM notification_queue
WHERE status = 'PENDING'
AND scheduled_send_time <= NOW()
AND (retry_count IS NULL OR retry_count < 3);

-- Test worker function
SELECT * FROM get_due_scheduled_emails(5);
```

### Test Permission Loading
```sql
-- Test all permissions list
SELECT COUNT(*) FROM get_all_permissions_list();

-- Test user overrides (replace with actual user_id)
SELECT * FROM get_user_permission_overrides('user-id-here');
```

### Test Vote Show Checkboxes
1. Go to Permission Management
2. Expand Vote Show module
3. Try ticking multiple checkboxes
4. Verify all checkboxes respond correctly ✅

### Test Scheduled Email Save
1. Go to HR Management
2. Click "Đặt lịch gửi email"
3. Fill in form (recipient, template, time)
4. Click "Đặt lịch gửi"
5. Verify email saved without 403 error ✅

## 📊 Impact

### Before:
- ❌ Scheduled emails stuck indefinitely
- ❌ Cannot manage user permissions
- ❌ Vote show checkboxes broken
- ❌ Cannot save scheduled emails (403 error)

### After:
- ✅ Emails auto-send on schedule
- ✅ Full permission management working
- ✅ All checkboxes work correctly
- ✅ Can save scheduled emails successfully

## ⚠️ Breaking Changes
**NONE** - Backward compatible

## 📝 Notes

- SQL script phải được chạy **SAU KHI MERGE** PR này
- Script có `DROP FUNCTION IF EXISTS` để handle conflicts
- Safe to run multiple times
- Frontend code changes work immediately sau khi deploy

## 🔗 Related

- Fixes email worker bugs from previous PRs
- Completes permission system implementation
- Improves React component stability

## ✅ Checklist

- [x] Code tested locally
- [x] SQL script verified
- [x] Documentation updated
- [x] No breaking changes
- [ ] SQL script will be run after merge
- [ ] Deployment verified in production

## 👥 Reviewers

@AnDang268

---

**⏱️ Estimated deployment time**: 5 phút
**🎯 Priority**: HIGH - Fixes critical production bugs


# 🔔 Hướng dẫn Apply Migration - Smart Notification Bell

## 📋 Tổng Quan

Migration này tạo hệ thống tracking thông báo đã đọc **theo từng thiết bị**:
- ✅ Hiển thị chỉ tin chưa đọc trong chuông
- ✅ Hỗ trợ cả user đăng nhập VÀ khách ẩn danh
- ✅ Mỗi thiết bị track riêng (via device fingerprint)
- ✅ Click notification → tự động ẩn khỏi bell
- ✅ Nút "Xóa lịch sử" reset notification reads

---

## 🎯 Các Bước Apply Migration

### Bước 1: Mở Supabase SQL Editor

1. Truy cập: https://supabase.com/dashboard/project/YOUR_PROJECT_ID/sql
2. Click **"New query"**

### Bước 2: Copy-Paste SQL

Mở file **`APPLY_NOTIFICATION_READS_MIGRATION.sql`** trong workspace, copy TOÀN BỘ nội dung và paste vào SQL Editor.

### Bước 3: Execute

1. Click nút **"Run"** (hoặc Ctrl+Enter)
2. Kiểm tra output: Phải thấy **"Success. No rows returned"**

### Bước 4: Verify

Chạy câu lệnh sau để xác nhận table đã tạo:

```sql
-- Kiểm tra table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'wiki_notification_reads';

-- Kiểm tra RPC functions exists
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('mark_notification_read', 'get_unread_notification_ids');
```

✅ Kết quả mong đợi:
- 1 table: `wiki_notification_reads`
- 2 functions: `mark_notification_read`, `get_unread_notification_ids`

---

## 🧪 Test Chức Năng

### Test 1: Load Unread Notifications (Anonymous)

```sql
-- Test function get unread IDs
SELECT public.get_unread_notification_ids('test_device_fp_123');
```

Kết quả: Danh sách UUID của các posts chưa đọc (= tất cả public posts nếu chưa có reads)

### Test 2: Mark Notification Read

```sql
-- Mark 1 post as read
SELECT public.mark_notification_read(
  'your_post_uuid_here',
  'test_device_fp_123'
);
```

Kết quả: `true` nếu thành công

### Test 3: Verify Read Record

```sql
-- Kiểm tra record đã insert
SELECT * FROM public.wiki_notification_reads
WHERE device_fingerprint = 'test_device_fp_123'
LIMIT 5;
```

Kết quả: Thấy row vừa insert với:
- `post_id`: UUID của post
- `device_fingerprint`: 'test_device_fp_123'
- `user_id`: NULL (anonymous)
- `read_at`: timestamp hiện tại

---

## 🚀 Kiểm Tra Trên Production

### Bước 1: Refresh Browser

1. Mở `/wiki` trên production site
2. Hard refresh: **Ctrl+Shift+R** (hoặc Cmd+Shift+R trên Mac)

### Bước 2: Check Notification Bell

1. Nhìn vào icon chuông ở header
2. **Badge số**: Hiển thị tổng số tin chưa đọc
3. Click vào bell → Dropdown hiển thị danh sách

### Bước 3: Test Click Notification

1. Click vào 1 notification trong dropdown
2. Sẽ navigate đến post detail
3. Quay lại `/wiki` → **Badge số giảm đi 1**
4. Mở bell dropdown → Tin vừa click **không còn trong danh sách**

### Bước 4: Test Per-Device Tracking

**Scenario: Anonymous user với 2 thiết bị khác nhau**

1. **Browser 1 (Normal mode)**:
   - Mở `/wiki`
   - Badge hiển thị: 10 tin chưa đọc
   - Click 3 notification → Badge còn 7

2. **Browser 2 (Incognito mode)** - Thiết bị khác:
   - Mở `/wiki`
   - Badge vẫn hiển thị: **10 tin chưa đọc** (không bị ảnh hưởng bởi Browser 1)
   - Fingerprint khác nhau → Tracking riêng

3. **Quay lại Browser 1**:
   - Badge vẫn là 7 (không bị ảnh hưởng bởi Browser 2)

### Bước 5: Test "Xóa lịch sử"

1. Click bell dropdown
2. Click nút **"Xóa lịch sử"** (icon Trash màu đỏ)
3. Confirm dialog
4. **Tất cả notification reads của device hiện tại bị xóa**
5. Badge quay lại số ban đầu (tất cả posts hiển thị unread)

---

## 📊 Database Schema Overview

```
wiki_notification_reads
├── id (UUID, PK)
├── post_id (UUID, FK -> company_wiki_posts)
├── user_id (UUID, FK -> auth.users, NULLABLE)
├── device_fingerprint (TEXT, for anonymous)
├── ip_address (INET)
└── read_at (TIMESTAMPTZ)

Unique Constraints:
- Authenticated: (post_id, user_id) WHERE user_id IS NOT NULL
- Anonymous: (post_id, device_fingerprint) WHERE user_id IS NULL
```

**Key Points:**
- 1 user/device chỉ có thể mark 1 post read 1 lần (unique constraint)
- Authenticated users: track by `user_id`
- Anonymous users: track by `device_fingerprint`
- IP address logged for analytics (không dùng cho uniqueness)

---

## 🔧 Troubleshooting

### Issue 1: Badge không giảm sau khi click notification

**Nguyên nhân**: Migration chưa apply hoặc RPC function lỗi

**Fix**:
1. Mở browser DevTools (F12)
2. Tab **Console**
3. Click notification → Xem error message
4. Nếu thấy `mark_notification_read is not a function`:
   - Re-apply migration SQL
   - Verify function exists: `SELECT * FROM pg_proc WHERE proname = 'mark_notification_read';`

### Issue 2: Badge hiển thị sai số lượng

**Nguyên nhân**: Cache hoặc stale state

**Fix**:
1. Hard refresh: Ctrl+Shift+R
2. Clear localStorage: `localStorage.clear()` trong Console
3. Restart browser

### Issue 3: Notification reads không sync giữa authenticated và anonymous

**Đây là behavior ĐÚNG!**

- Khi user **chưa đăng nhập**: Reads tracked by `device_fingerprint`
- Khi user **đã đăng nhập**: Reads tracked by `user_id`
- **Không tự động migrate** reads từ anonymous → authenticated

Nếu muốn sync:
```sql
-- Manual migration (chỉ khi cần thiết)
UPDATE wiki_notification_reads
SET user_id = 'authenticated_user_uuid'
WHERE device_fingerprint = 'known_fingerprint'
  AND user_id IS NULL;
```

### Issue 4: RPC function trả về empty array

**Debug steps**:

```sql
-- 1. Kiểm tra có public posts không
SELECT COUNT(*) FROM company_wiki_posts
WHERE is_public = TRUE
  AND published_at IS NOT NULL
  AND (expiry_date IS NULL OR expiry_date > NOW());

-- 2. Kiểm tra auth context
SELECT auth.uid(); -- NULL nếu anonymous

-- 3. Test function trực tiếp
SELECT * FROM public.get_unread_notification_ids('test_fp');
```

---

## ✅ Checklist Hoàn Thành

- [ ] Migration SQL đã apply thành công (Step 1-3)
- [ ] Table `wiki_notification_reads` exists (Step 4)
- [ ] 2 RPC functions exist (Step 4)
- [ ] Test function returns data (Test 1-3)
- [ ] Production site hard refresh (Production Step 1)
- [ ] Badge hiển thị số unread (Production Step 2)
- [ ] Click notification → badge giảm (Production Step 3)
- [ ] Per-device tracking hoạt động (Production Step 4)
- [ ] "Xóa lịch sử" button works (Production Step 5)

---

## 🎨 Expected UI Behavior

**Before Click Notification:**
```
🔔 (10)  ← Badge màu xanh với số 10
```

**After Click 3 Notifications:**
```
🔔 (7)   ← Badge giảm xuống 7
```

**Dropdown Content (Before):**
```
┌─────────────────────────────────────┐
│ Tin chưa đọc (10)      [Xóa lịch sử]│
├─────────────────────────────────────┤
│ 📄 Quy định làm việc từ xa          │
│ 📊 Báo cáo tài chính Q4             │
│ 🎉 Thông báo tăng lương             │
│ ... (7 more)                        │
├─────────────────────────────────────┤
│      Xem tất cả 10 tin              │
└─────────────────────────────────────┘
```

**Dropdown Content (After Click 3):**
```
┌─────────────────────────────────────┐
│ Tin chưa đọc (7)       [Xóa lịch sử]│
├─────────────────────────────────────┤
│ 🏥 Chính sách bảo hiểm mới          │
│ 📚 Hướng dẫn onboarding             │
│ ... (5 more)                        │
├─────────────────────────────────────┤
│      Xem tất cả 7 tin               │
└─────────────────────────────────────┘
```

**Empty State:**
```
┌─────────────────────────────────────┐
│ Tin chưa đọc (0)       [Xóa lịch sử]│
├─────────────────────────────────────┤
│         🔔                          │
│  Bạn đã xem hết tất cả!             │
│                                     │
└─────────────────────────────────────┘
```

---

## 📝 Migration Files Reference

1. **`supabase/migrations/20251213000002_create_wiki_notification_reads.sql`**
   - Official timestamped migration
   - Use with `npx supabase db push` if using CLI

2. **`APPLY_NOTIFICATION_READS_MIGRATION.sql`**
   - Copy-paste friendly version
   - Same content, formatted for SQL Editor
   - Recommended for manual apply

3. **`src/services/wikiNotificationReadService.ts`**
   - Service layer for notification reads
   - Methods: markAsRead, getUnreadPostIds, clearAllReads

4. **`src/pages/Wiki/WikiList.tsx`**
   - UI integration
   - Bell dropdown component
   - Device fingerprint usage

---

## 🎯 Tóm Tắt Flow

```
User mở /wiki
    ↓
wikiNotificationReadService.getUnreadPostIds(deviceFingerprint)
    ↓
RPC: get_unread_notification_ids()
    ↓
Return: [uuid1, uuid2, uuid3, ...] (posts chưa có trong wiki_notification_reads)
    ↓
Badge: (3) ← Hiển thị 3 tin chưa đọc
    ↓
User click notification
    ↓
wikiNotificationReadService.markAsRead(postId, deviceFingerprint)
    ↓
RPC: mark_notification_read()
    ↓
INSERT INTO wiki_notification_reads (post_id, device_fingerprint, ...)
    ↓
setUnreadNotificationIds(prev => prev.filter(id => id !== postId))
    ↓
Badge: (2) ← Giảm xuống 2 tin
```

---

✅ **Migration ready to apply! Follow steps above.**

🚀 **Commit**: `f9cbe9e` - feat: Smart notification bell with per-device read tracking

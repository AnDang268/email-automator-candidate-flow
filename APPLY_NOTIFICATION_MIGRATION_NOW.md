# 🚨 URGENT: Apply Notification Migration

## Vấn đề
Website bị lỗi **502 Bad Gateway + CORS error** vì RPC functions chưa tồn tại trên Supabase production:
- `get_unread_notification_ids()`
- `mark_notification_read()`

## ✅ Giải Pháp Nhanh (2 phút)

### Bước 1: Mở Supabase Dashboard
1. Truy cập: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf
2. Click **SQL Editor** ở sidebar trái

### Bước 2: Copy Migration SQL
**Mở file này và COPY TOÀN BỘ:**
```
supabase/migrations/20251213000002_create_wiki_notification_reads.sql
```

### Bước 3: Paste & Run
1. Paste vào SQL Editor
2. Click **Run** (hoặc Ctrl+Enter)
3. Chờ ~5 giây cho migration chạy xong

### Bước 4: Verify
Chạy query này để verify:
```sql
-- Check table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'wiki_notification_reads';

-- Check functions exist
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('mark_notification_read', 'get_unread_notification_ids');
```

**Kết quả mong đợi:**
- 1 table: `wiki_notification_reads`
- 2 functions: `mark_notification_read`, `get_unread_notification_ids`

### Bước 5: Test Website
1. Refresh trang Wiki: https://email-automator-candidate-flow-5u87pjvnp-khoi-dangs-projects.vercel.app/wiki
2. Mở DevTools Console (F12)
3. Click vào notification bell
4. ✅ Không còn lỗi 502 hoặc CORS

---

## 📋 Chi Tiết Migration

**Tạo:**
- ✅ Table `wiki_notification_reads` - track đã đọc
- ✅ Function `mark_notification_read()` - đánh dấu đã đọc
- ✅ Function `get_unread_notification_ids()` - lấy danh sách chưa đọc
- ✅ RLS policies cho authenticated + anonymous users
- ✅ Indexes để optimize queries

**Không ảnh hưởng:**
- Không xóa data cũ
- Không sửa table existing
- Safe to run nhiều lần (idempotent)

---

## 🆘 Nếu Vẫn Lỗi

### Kiểm tra Permissions:
```sql
-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.mark_notification_read(UUID, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.mark_notification_read(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_unread_notification_ids(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.get_unread_notification_ids(TEXT) TO authenticated;

-- Grant table permissions
GRANT SELECT, INSERT, DELETE ON public.wiki_notification_reads TO anon;
GRANT SELECT, INSERT, DELETE ON public.wiki_notification_reads TO authenticated;
```

### Test RPC Directly:
```sql
-- Test get unread (anonymous)
SELECT * FROM get_unread_notification_ids('test_fingerprint_123');

-- Test mark as read (will need actual post ID)
SELECT mark_notification_read('YOUR_POST_ID_HERE', 'test_fingerprint_123');
```

---

## 📞 Support
Nếu migration fail, check error message trong SQL Editor và báo lại!

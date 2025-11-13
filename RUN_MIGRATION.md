# 🚀 Hướng dẫn chạy Migration - Interview Routing Dynamic Rounds

## ⚠️ **BẮT BUỘC: Phải chạy migration này trước khi sử dụng tính năng mới!**

Migration file: `supabase/migrations/20251113000000_make_interview_rounds_dynamic.sql`

---

## Cách 1: Qua Supabase Dashboard (KHUYẾN NGHỊ) ✅

### Bước 1: Mở Supabase SQL Editor

1. Vào dashboard: https://supabase.com/dashboard/project/YOUR_PROJECT_ID/sql/new

2. Hoặc:
   - Vào project của bạn
   - Chọn menu **"SQL Editor"** bên trái
   - Nhấn **"New query"**

### Bước 2: Copy SQL vào Editor

1. Mở file: `supabase/migrations/20251113000000_make_interview_rounds_dynamic.sql`

2. Copy **TOÀN BỘ** nội dung file (từ dòng đầu đến dòng cuối)

3. Paste vào SQL Editor

### Bước 3: Chạy Migration

1. Nhấn nút **"Run"** (hoặc Ctrl+Enter / Cmd+Enter)

2. Đợi khoảng 5-10 giây

3. Kiểm tra kết quả:
   - ✅ **Success** → Migration đã chạy xong!
   - ❌ **Error** → Xem phần "Troubleshooting" bên dưới

### Bước 4: Verify

Chạy query này để kiểm tra:

```sql
-- Kiểm tra cột mới đã được thêm chưa
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'interview_routing_rules'
  AND column_name IN ('display_order', 'is_final_stage');
```

Kết quả mong đợi:
```
column_name     | data_type
----------------|----------
display_order   | integer
is_final_stage  | boolean
```

### Bước 5: Test

1. Reload trang Interview Routing: `/interview-routing`

2. Kiểm tra:
   - ✅ Trang load không có lỗi 400
   - ✅ Các vòng phỏng vấn hiển thị với số thứ tự (#1, #2, #3, #4)
   - ✅ Có nút "Thêm vòng mới"
   - ✅ Có nút mũi tên lên/xuống để sắp xếp

---

## Cách 2: Qua Supabase CLI (cho Developer)

### Điều kiện:
- Đã cài đặt Supabase CLI
- Đã link project với: `supabase link`

### Lệnh:

```bash
# Nếu đang ở local development
supabase db reset

# Hoặc push migration lên remote
supabase db push
```

⚠️ **Lưu ý:** `db reset` sẽ xóa toàn bộ data và chạy lại tất cả migrations!

---

## Cách 3: Manual SQL Commands (nếu 2 cách trên không được)

Copy từng block SQL này vào SQL Editor và chạy tuần tự:

### Block 1: Bỏ constraints cũ
```sql
ALTER TABLE interview_routing_rules
  DROP CONSTRAINT IF EXISTS interview_routing_rules_stage_check;

ALTER TABLE interview_routing_rules
  DROP CONSTRAINT IF EXISTS interview_routing_rules_next_stage_check;
```

### Block 2: Thêm cột mới
```sql
ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS is_final_stage BOOLEAN DEFAULT false;
```

### Block 3: Update data hiện tại
```sql
UPDATE interview_routing_rules
SET display_order = CASE stage
  WHEN 'screening' THEN 1
  WHEN 'interview_r1' THEN 2
  WHEN 'interview_r2' THEN 3
  WHEN 'final_decision' THEN 4
  ELSE 999
END
WHERE display_order = 0;

UPDATE interview_routing_rules
SET is_final_stage = true
WHERE next_stage IS NULL;
```

### Block 4: Tạo indexes
```sql
CREATE INDEX IF NOT EXISTS idx_interview_routing_rules_display_order
  ON interview_routing_rules(display_order);

CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_routing_rules_stage_active
  ON interview_routing_rules(stage)
  WHERE is_active = true;
```

### Block 5: Tạo trigger
```sql
CREATE OR REPLACE FUNCTION set_default_display_order()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.display_order IS NULL OR NEW.display_order = 0 THEN
    SELECT COALESCE(MAX(display_order), 0) + 1
    INTO NEW.display_order
    FROM interview_routing_rules
    WHERE is_active = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_default_display_order ON interview_routing_rules;

CREATE TRIGGER trigger_set_default_display_order
  BEFORE INSERT ON interview_routing_rules
  FOR EACH ROW
  EXECUTE FUNCTION set_default_display_order();
```

### Block 6: Grant permissions
```sql
GRANT INSERT, DELETE ON interview_routing_rules TO authenticated;
```

---

## 🔍 Troubleshooting

### Lỗi: "column display_order does not exist"

**Nguyên nhân:** Migration chưa chạy hoặc chưa chạy xong.

**Giải pháp:**
1. Chạy lại migration theo Cách 1 hoặc Cách 3
2. Verify bằng query:
   ```sql
   SELECT * FROM interview_routing_rules LIMIT 1;
   ```
3. Kiểm tra có cột `display_order` và `is_final_stage` không

### Lỗi: "constraint already exists"

**Nguyên nhân:** Một phần migration đã chạy rồi.

**Giải pháp:** Không sao, tiếp tục chạy các phần còn lại. Lỗi này không ảnh hưởng.

### Lỗi: "permission denied"

**Nguyên nhân:** Tài khoản không có quyền ALTER TABLE.

**Giải pháp:**
1. Đảm bảo đang login với owner account
2. Hoặc liên hệ admin project để chạy migration

### Lỗi 400 vẫn còn sau khi chạy migration

**Nguyên nhân:** Cache hoặc session cũ.

**Giải pháp:**
1. Clear browser cache và cookies
2. Hard reload: Ctrl+Shift+R (Windows/Linux) hoặc Cmd+Shift+R (Mac)
3. Logout rồi login lại
4. Thử incognito/private window

---

## ✅ Sau khi chạy migration thành công

Bạn sẽ có thể:

1. ✅ **Thêm vòng mới**: Nhấn "Thêm vòng mới" để tạo vòng tùy chỉnh
2. ✅ **Xóa vòng**: Nhấn trash icon để xóa vòng không cần
3. ✅ **Sắp xếp vòng**: Dùng mũi tên ↑↓ để thay đổi thứ tự
4. ✅ **Thêm người phỏng vấn**: Tự động lưu khi thêm/xóa
5. ✅ **Không giới hạn số vòng**: Tạo bao nhiêu vòng cũng được

---

## 📝 Notes

- Migration này **KHÔNG XÓA** data hiện tại
- Các vòng phỏng vấn cũ vẫn hoạt động bình thường
- Chỉ thêm tính năng mới (dynamic rounds)
- Có thể rollback nếu cần (xóa 2 cột: display_order, is_final_stage)

---

## 🆘 Cần trợ giúp?

Nếu gặp vấn đề:

1. Kiểm tra logs trong Supabase Dashboard → Logs
2. Xem error message chi tiết
3. Chụp màn hình error và gửi cho team
4. Hoặc liên hệ support

---

**File migration:** `supabase/migrations/20251113000000_make_interview_rounds_dynamic.sql`

**Tạo bởi:** Claude AI
**Ngày tạo:** 2025-11-13

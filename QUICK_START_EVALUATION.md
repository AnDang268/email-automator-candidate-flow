# ⚡ Quick Start - Evaluation System

## 🚀 Chạy Migration trong 2 phút!

### Bước 1: Mở Supabase SQL Editor

Click link này: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql

### Bước 2: Copy & Paste SQL

1. Mở file: **`create-evaluation-table.sql`** (ở root project)
2. Copy **TOÀN BỘ** nội dung file
3. Paste vào SQL Editor
4. Click **"RUN"** (hoặc Ctrl+Enter)

### Bước 3: Xem kết quả

Sau khi chạy, bạn sẽ thấy:

```
✅ MIGRATION COMPLETE!
====================================
Table exists: true
RLS policies: 3
Indexes: 9

🎉 Evaluation system is ready to use!
```

---

## ✅ Verify Migration

Chạy query này để verify:

```sql
-- Check table
SELECT COUNT(*) FROM candidate_evaluations;
-- Expected: 0 (table exists but empty)

-- Check structure
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'candidate_evaluations'
ORDER BY ordinal_position;
-- Expected: ~25 columns
```

---

## 🎯 Sử dụng ngay!

1. **Reload app** (Ctrl+F5)
2. **Vào Dashboard**
3. **Click button "Đánh giá"** (màu tím, icon Award) trên bất kỳ ứng viên nào
4. **Điền form và lưu**
5. **Xem kết quả:**

```sql
SELECT
  candidate_id,
  evaluation_stage,
  evaluation_type,
  overall_rating,
  evaluator_name,
  created_at
FROM candidate_evaluations
ORDER BY created_at DESC;
```

---

## 🐛 Nếu có lỗi

### "Table already exists"
✅ Perfect! Migration đã chạy rồi, bỏ qua bước này.

### "Permission denied"
❌ Đảm bảo bạn đã login vào Supabase với quyền admin.

### "Syntax error"
❌ Copy lại toàn bộ file `create-evaluation-table.sql`, đảm bảo không bị thiếu.

---

## 📚 Tài liệu khác

- [RUN_EVALUATION_MIGRATION.md](./RUN_EVALUATION_MIGRATION.md) - Chi tiết đầy đủ
- [EVALUATION_SYSTEM_DESIGN.md](./docs/EVALUATION_SYSTEM_DESIGN.md) - System design
- [EVALUATION_INTEGRATION_GUIDE.md](./docs/EVALUATION_INTEGRATION_GUIDE.md) - Integration guide

---

## ✨ Features

Sau khi migration thành công, bạn có thể:

- ✅ Đánh giá ứng viên ở các giai đoạn: Screening, Interview R1, R2, Final Decision
- ✅ Quyết định: Accept, Reject, Hold, Forward
- ✅ Rating 4 tiêu chí (1-5 sao): Overall, Technical, Cultural Fit, Communication
- ✅ Ghi chú điểm mạnh, điểm yếu, lý do quyết định
- ✅ Xem lịch sử đánh giá của mỗi ứng viên
- ✅ Analytics và báo cáo (coming soon)

---

Last Updated: 2025-11-09
Migration File: create-evaluation-table.sql
Status: Ready to Run ⚡

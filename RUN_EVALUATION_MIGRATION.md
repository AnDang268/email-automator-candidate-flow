# 🚀 Chạy Migration cho Candidate Evaluation System

## ⚡ Quick Start

### Bước 1: Mở Supabase SQL Editor

1. Truy cập: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql
2. Đăng nhập vào project của bạn
3. Click **"SQL Editor"** ở sidebar bên trái

### Bước 2: Chạy Migration

Copy toàn bộ nội dung file sau và paste vào SQL Editor:

**File:** `supabase/migrations/20251109000001_create_candidate_evaluations_table.sql`

Hoặc chạy từng bước:

#### Option A: Chạy Full Migration (Khuyến nghị)

```sql
-- Copy toàn bộ nội dung từ file migration và chạy
-- File: supabase/migrations/20251109000001_create_candidate_evaluations_table.sql
```

#### Option B: Kiểm tra trước khi chạy

1. **Check xem table đã tồn tại chưa:**

```sql
SELECT EXISTS (
  SELECT FROM pg_tables
  WHERE schemaname = 'public'
  AND tablename = 'candidate_evaluations'
);
```

- Nếu kết quả = `false` → Chạy migration
- Nếu kết quả = `true` → Table đã tồn tại, bỏ qua bước này

2. **Nếu chưa có, chạy migration:**

Copy nội dung từ: `supabase/migrations/20251109000001_create_candidate_evaluations_table.sql`

### Bước 3: Verify Migration

Sau khi chạy xong, kiểm tra:

```sql
-- 1. Check table exists
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename = 'candidate_evaluations';
-- Expected: 1 row, rowsecurity = true

-- 2. Check columns
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'candidate_evaluations'
ORDER BY ordinal_position;
-- Expected: ~25 columns

-- 3. Check RLS policies
SELECT policyname, cmd
FROM pg_policies
WHERE tablename = 'candidate_evaluations';
-- Expected: 3 policies (SELECT, INSERT, UPDATE)

-- 4. Check indexes
SELECT indexname
FROM pg_indexes
WHERE tablename = 'candidate_evaluations';
-- Expected: 7+ indexes
```

---

## ✅ Verification Checklist

- [ ] Table `candidate_evaluations` created
- [ ] RLS enabled (rowsecurity = true)
- [ ] 3 policies created (SELECT, INSERT, UPDATE)
- [ ] 7+ indexes created
- [ ] Functions created (update_candidate_evaluations_updated_at, get_candidate_evaluation_summary)
- [ ] Trigger created (trigger_update_candidate_evaluations_updated_at)

---

## 🧪 Test Migration

Sau khi migration thành công, test bằng cách:

### 1. Tạo một evaluation test:

```sql
INSERT INTO candidate_evaluations (
  candidate_id,
  evaluation_stage,
  evaluation_type,
  overall_rating,
  evaluator_id,
  evaluator_name,
  evaluator_role
)
SELECT
  c.id,
  'screening',
  'accept',
  4,
  auth.uid(),
  'Test Evaluator',
  'hr'
FROM candidates c
LIMIT 1;
```

### 2. Query để xem:

```sql
SELECT
  id,
  candidate_id,
  evaluation_stage,
  evaluation_type,
  overall_rating,
  evaluator_name,
  created_at
FROM candidate_evaluations
ORDER BY created_at DESC
LIMIT 1;
```

### 3. Xóa test data:

```sql
DELETE FROM candidate_evaluations
WHERE evaluator_name = 'Test Evaluator';
```

---

## 🐛 Troubleshooting

### Issue: "relation already exists"

**Giải pháp:** Table đã được tạo rồi, không cần chạy lại

### Issue: "permission denied"

**Giải pháp:** Đảm bảo bạn đã login vào Supabase với quyền admin

### Issue: "syntax error"

**Giải pháp:**
1. Copy lại toàn bộ file migration
2. Đảm bảo không bị thiếu dấu `;` hoặc quote

---

## 📊 Sau khi Migration

Bây giờ bạn có thể:

1. ✅ Mở app và thấy button "Đánh giá" trên mỗi ứng viên
2. ✅ Click button để mở form đánh giá
3. ✅ Điền thông tin và lưu
4. ✅ Dữ liệu được lưu vào `candidate_evaluations` table

---

## 🔒 Security Notes

- ✅ RLS đã enabled - chỉ evaluator mới sửa được đánh giá của mình
- ✅ Không ai có thể xóa evaluation (audit trail)
- ✅ Chỉ có thể sửa trong vòng 24h và khi `is_final = false`
- ✅ Tất cả users có thể xem evaluations (cho analytics)

---

## 📚 Related Files

- Migration: `supabase/migrations/20251109000001_create_candidate_evaluations_table.sql`
- Check Script: `check_and_run_evaluation_migration.sql`
- Integration Guide: `docs/EVALUATION_INTEGRATION_GUIDE.md`
- System Design: `docs/EVALUATION_SYSTEM_DESIGN.md`
- UI Component: `src/components/CandidateEvaluationDialog.tsx`

---

Last Updated: 2025-11-09
Status: Ready to Run

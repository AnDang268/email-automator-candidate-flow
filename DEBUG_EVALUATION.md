# 🐛 Debug Evaluation System - No Data Showing

## Vấn đề: Đã lưu đánh giá nhưng không thấy dữ liệu

### ✅ Các bước kiểm tra:

---

## Bước 1: Kiểm tra dữ liệu trong Database

### A. Mở Supabase SQL Editor
https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql

### B. Chạy file kiểm tra
Copy và paste toàn bộ file `check-evaluations.sql` vào SQL Editor và RUN.

### C. Kết quả mong đợi:

```sql
-- 1. Total evaluations
check_name           | count
---------------------|------
Total evaluations    | > 0    ← Phải > 0

-- 2. Recent evaluations
Sẽ hiện 5 đánh giá gần nhất với đầy đủ thông tin

-- 3. Candidates with evaluations
Danh sách ứng viên có đánh giá

-- 4. RLS Policies
Phải có 3 policies:
- Users can view all evaluations (SELECT)
- Users can create evaluations (INSERT)
- Users can update own recent evaluations (UPDATE)

-- 5. Test report query
Phải trả về data với join candidates thành công
```

### D. Nếu count = 0
→ **Dữ liệu chưa lưu vào database!**
→ Kiểm tra lại form đánh giá có lỗi gì không

### E. Nếu count > 0 nhưng query 5 bị lỗi
→ **Vấn đề RLS hoặc foreign key**

---

## Bước 2: Kiểm tra Console Log trong Browser

### A. Mở DevTools
F12 hoặc Right-click → Inspect → Console tab

### B. Reload trang báo cáo
`/evaluation-report`

### C. Tìm các log sau:

```javascript
📊 [EvaluationReport] Fetching evaluations...
📊 [EvaluationReport] Query result: { data: [...], error: null, count: X }
✅ [EvaluationReport] Transformed data: { count: X, sample: {...} }
```

### D. Nếu thấy lỗi:
```javascript
❌ [EvaluationReport] Query error: {...}
```
→ Copy error message và gửi cho tôi

---

## Bước 3: Kiểm tra Tab "Đánh giá" trong Profile

### A. Mở Profile Dialog
Click vào bất kỳ ứng viên nào → Click tab "Đánh giá"

### B. Kiểm tra Console
```javascript
📊 [EvaluationHistory] Fetching evaluations for candidate: <uuid>
📊 [EvaluationHistory] Query result: { data: [...], error: null, count: X }
✅ [EvaluationHistory] Loaded evaluations: X
```

### C. Nếu count = 0
→ Ứng viên này chưa có đánh giá
→ Thử với ứng viên khác (ứng viên mà bạn đã đánh giá)

---

## Bước 4: Kiểm tra RLS Policies

### Chạy query này trong Supabase SQL Editor:

```sql
-- Test SELECT permission
SELECT COUNT(*) FROM candidate_evaluations;
-- Nếu bị lỗi "permission denied" → RLS chặn
```

### Nếu bị chặn, chạy:
```sql
-- Disable RLS tạm thời để test (KHÔNG NÊN làm trên production!)
ALTER TABLE candidate_evaluations DISABLE ROW LEVEL SECURITY;

-- Test lại
SELECT COUNT(*) FROM candidate_evaluations;

-- Enable lại
ALTER TABLE candidate_evaluations ENABLE ROW LEVEL SECURITY;
```

---

## Bước 5: Kiểm tra Migration đã chạy chưa

### Chạy query:
```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'candidate_evaluations'
ORDER BY ordinal_position;
```

### Phải có ít nhất 20 columns:
- id
- candidate_id
- application_id
- evaluation_stage
- evaluation_type
- overall_rating
- technical_rating
- cultural_fit_rating
- communication_rating
- strengths
- weaknesses
- notes
- decision_reason
- evaluator_id
- evaluator_name
- evaluator_role
- evaluated_at
- **next_interview_date** ← Phải có cột này!
- is_final
- created_at
- updated_at

---

## 🔧 Quick Fixes

### Fix 1: Re-run migrations
```sql
-- Chạy lại 2 files:
1. create-evaluation-table.sql
2. add-next-interview-date.sql
```

### Fix 2: Check foreign key constraint
```sql
-- Kiểm tra candidates table có data không
SELECT COUNT(*) FROM candidates;

-- Nếu = 0 → Tạo candidate trước khi đánh giá
```

### Fix 3: Clear browser cache
Ctrl+Shift+Delete → Clear cache → Reload trang

---

## 📋 Checklist

Gửi cho tôi kết quả của các bước sau:

- [ ] `SELECT COUNT(*) FROM candidate_evaluations;` → Kết quả: ___
- [ ] `SELECT COUNT(*) FROM candidates;` → Kết quả: ___
- [ ] Console log có lỗi gì không? → Screenshot
- [ ] RLS policies có 3 policies không? → Yes/No
- [ ] Column `next_interview_date` đã tồn tại? → Yes/No
- [ ] Thử đánh giá 1 ứng viên mới → Có lỗi gì không?

---

## 🆘 Nếu vẫn không được

Gửi cho tôi:
1. Screenshot console log (F12)
2. Kết quả chạy `check-evaluations.sql`
3. Candidate ID mà bạn đã đánh giá

Tôi sẽ debug chi tiết hơn! 🔍

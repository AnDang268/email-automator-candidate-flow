# Analytics Dashboard - Hướng dẫn khắc phục "Không có dữ liệu"

## Vấn đề

Analytics Dashboard hiện tại không hiển thị dữ liệu vì:
1. Chưa có dữ liệu trong bảng `candidate_evaluations`
2. RPC functions cần được cập nhật để hỗ trợ các bộ lọc mới

## Giải pháp - 2 bước đơn giản

### Bước 1: Cập nhật RPC Functions (Migration)

Mở **Supabase Dashboard** > **SQL Editor** và chạy SQL sau:

```sql
-- Drop old functions first to avoid "function name is not unique" error
DROP FUNCTION IF EXISTS get_recruitment_funnel_analytics(timestamptz, timestamptz) CASCADE;
DROP FUNCTION IF EXISTS compare_evaluator_performance(integer) CASCADE;
DROP FUNCTION IF EXISTS get_rejection_analysis(integer) CASCADE;
DROP FUNCTION IF EXISTS get_candidate_quality_by_source(integer) CASCADE;
```

**Sau đó**, copy toàn bộ nội dung file `supabase/migrations/20251120000001_add_analytics_filters.sql` và chạy trong SQL Editor.

<details>
<summary>Hoặc chạy migration đầy đủ (đã bao gồm DROP commands)</summary>

```sql
-- Xem trong file: supabase/migrations/20251120000001_add_analytics_filters.sql
-- File đã được cập nhật với DROP commands
```

</details>

### Bước 2: Tạo dữ liệu mẫu

Mở **Supabase Dashboard** > **SQL Editor** và chạy script sau:

```sql
-- Seed Analytics Data
-- Tạo 50 candidates và 100+ evaluations mẫu

DO $$
DECLARE
  v_candidate_id UUID;
  v_evaluator_id UUID;
  v_source TEXT;
  v_stage TEXT;
  v_eval_type TEXT;
  v_role TEXT;
  i INTEGER;
BEGIN
  -- Get first user as evaluator (replace with your user ID if needed)
  SELECT id INTO v_evaluator_id FROM auth.users LIMIT 1;

  IF v_evaluator_id IS NULL THEN
    RAISE EXCEPTION 'No user found. Please create a user first.';
  END IF;

  RAISE NOTICE 'Creating sample data for Analytics Dashboard...';

  -- Create 50 sample candidates
  FOR i IN 1..50 LOOP
    -- Random source
    v_source := (ARRAY['LinkedIn', 'Indeed', 'Referral', 'Company Website', 'JobStreet'])[1 + floor(random() * 5)];

    INSERT INTO candidates (
      name, email, phone, source, status, position,
      created_at
    ) VALUES (
      'Candidate ' || i,
      'candidate' || i || '@example.com',
      '098' || lpad(i::text, 7, '0'),
      v_source,
      (ARRAY['new', 'screening', 'interviewing', 'offer', 'hired', 'rejected'])[1 + floor(random() * 6)],
      (ARRAY['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'DevOps Engineer'])[1 + floor(random() * 4)],
      NOW() - (random() * interval '90 days')
    )
    RETURNING id INTO v_candidate_id;

    -- Create 1-4 evaluations per candidate
    FOR j IN 1..(1 + floor(random() * 4))::INTEGER LOOP
      -- Determine stage
      v_stage := (ARRAY['screening', 'interview_r1', 'interview_r2', 'final_decision'])[j];

      -- Determine evaluation type (more accepts than rejects)
      IF random() < 0.6 THEN
        v_eval_type := 'accept';
      ELSIF random() < 0.85 THEN
        v_eval_type := (ARRAY['reject', 'hold', 'forward'])[1 + floor(random() * 3)];
      ELSE
        v_eval_type := 'reject';
      END IF;

      -- Determine evaluator role based on stage
      v_role := CASE v_stage
        WHEN 'screening' THEN 'hr'
        WHEN 'interview_r1' THEN (ARRAY['hr', 'interviewer'])[1 + floor(random() * 2)]
        WHEN 'interview_r2' THEN (ARRAY['interviewer', 'manager'])[1 + floor(random() * 2)]
        ELSE (ARRAY['manager', 'director'])[1 + floor(random() * 2)]
      END;

      INSERT INTO candidate_evaluations (
        candidate_id,
        evaluation_stage,
        evaluation_type,
        overall_rating,
        technical_rating,
        cultural_fit_rating,
        communication_rating,
        strengths,
        weaknesses,
        decision_reason,
        notes,
        evaluator_id,
        evaluator_name,
        evaluator_role,
        evaluator_department,
        evaluated_at,
        can_reconsider,
        is_final
      ) VALUES (
        v_candidate_id,
        v_stage,
        v_eval_type,
        1 + floor(random() * 5),
        1 + floor(random() * 5),
        1 + floor(random() * 5),
        1 + floor(random() * 5),
        ARRAY['Kỹ năng kỹ thuật tốt', 'Giao tiếp tốt'],
        CASE WHEN v_eval_type = 'reject' THEN ARRAY['Thiếu kinh nghiệm'] ELSE ARRAY[]::TEXT[] END,
        CASE WHEN v_eval_type = 'reject' THEN
          (ARRAY['Thiếu kinh nghiệm kỹ thuật', 'Yêu cầu lương quá cao', 'Kỹ năng giao tiếp kém'])[1 + floor(random() * 3)]
        ELSE NULL END,
        'Evaluation notes for candidate at ' || v_stage || ' stage',
        v_evaluator_id,
        'HR Manager',
        v_role,
        'Engineering',
        NOW() - (random() * interval '90 days'),
        v_eval_type = 'reject' AND random() > 0.5,
        j >= 3 AND (v_eval_type = 'accept' OR v_eval_type = 'reject')
      );

      -- Stop if rejected
      EXIT WHEN v_eval_type = 'reject';
    END LOOP;
  END LOOP;

  RAISE NOTICE 'Successfully created sample data!';
  RAISE NOTICE 'Created 50 candidates and ~100-150 evaluations';
END $$;

-- Show summary
SELECT 'Total Evaluations' as metric, COUNT(*)::TEXT as value FROM candidate_evaluations
UNION ALL
SELECT 'Total Candidates', COUNT(*)::TEXT FROM candidates;

-- Show breakdown by type
SELECT
  evaluation_type,
  COUNT(*) as count
FROM candidate_evaluations
GROUP BY evaluation_type
ORDER BY count DESC;

-- Show breakdown by stage
SELECT
  evaluation_stage,
  COUNT(*) as count
FROM candidate_evaluations
GROUP BY evaluation_stage
ORDER BY count DESC;
```

### Bước 3: Kiểm tra Dashboard

1. Reload trang Analytics Dashboard
2. Bạn sẽ thấy dữ liệu xuất hiện trên 4 báo cáo:
   - **Recruitment Funnel**: Phân tích theo từng giai đoạn
   - **Evaluator Performance**: So sánh hiệu suất theo vai trò
   - **Rejection Analysis**: Top lý do từ chối
   - **Source Quality**: ROI theo kênh tuyển dụng

3. Thử các bộ lọc mới:
   - **Khoảng thời gian**: 7 ngày, 30 ngày, 90 ngày, Tất cả
   - **Vai trò đánh giá**: HR, Interviewer, Manager, Director
   - **Giai đoạn đánh giá**: Screening, Interview R1, Interview R2, Final Decision
   - **Loại quyết định**: Accept, Reject, Hold, Forward

## Tính năng mới đã thêm

### 1. Bộ lọc đa dạng
- Lọc theo vai trò người đánh giá
- Lọc theo giai đoạn tuyển dụng
- Lọc theo loại quyết định
- Lọc theo khoảng thời gian

### 2. UI cải thiện
- Hiển thị tóm tắt các bộ lọc đang active
- Nút "Xóa bộ lọc" để reset nhanh
- Responsive design cho mobile

### 3. RPC Functions được cập nhật
- `get_recruitment_funnel_analytics`: Hỗ trợ filter theo role và type
- `compare_evaluator_performance`: Hỗ trợ filter theo stage và type
- `get_rejection_analysis`: Hỗ trợ filter theo role và stage
- `get_candidate_quality_by_source`: Hỗ trợ filter theo role và stage

## Kiểm tra kết quả

Sau khi seed data, chạy query này để xem tổng quan:

```sql
SELECT
  'Total Evaluations' as metric,
  COUNT(*)::TEXT as value
FROM candidate_evaluations

UNION ALL

SELECT
  'Evaluations last 30 days',
  COUNT(*)::TEXT
FROM candidate_evaluations
WHERE evaluated_at > NOW() - INTERVAL '30 days';
```

## Troubleshooting

### Lỗi "No user found"
Bạn cần có ít nhất 1 user trong hệ thống. Đăng ký/đăng nhập vào app trước.

### Migration lỗi "function already exists"
RPC functions đã tồn tại. Bỏ qua lỗi này và tiếp tục với Bước 2.

### Dashboard vẫn trống
1. Kiểm tra Console trong DevTools (F12)
2. Xem có lỗi từ RPC functions không
3. Chạy query kiểm tra data ở trên

## Files đã thay đổi

- `src/pages/AnalyticsDashboard.tsx` - UI và logic lọc mới
- `supabase/migrations/20251120000001_add_analytics_filters.sql` - RPC functions cập nhật
- `scripts/seed-analytics-data.ts` - Script seed dữ liệu (optional, dùng TypeScript)
- `scripts/ANALYTICS_SETUP.md` - Hướng dẫn chi tiết

## Sử dụng trong Production

Trong production, dữ liệu sẽ được tạo tự động khi HR/Interviewer đánh giá candidates thông qua UI của hệ thống.

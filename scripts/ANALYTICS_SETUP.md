# Analytics Dashboard Setup Guide

## Vấn đề: Dashboard không có dữ liệu

Analytics Dashboard yêu cầu dữ liệu trong bảng `candidate_evaluations` để hoạt động. Nếu bạn thấy dashboard trống, hãy làm theo các bước sau:

## Bước 1: Áp dụng Migration

Migration này cập nhật các RPC functions để hỗ trợ thêm filter parameters.

### Cách 1: Sử dụng Supabase CLI

```bash
npx supabase db push
```

### Cách 2: Sử dụng psql

```bash
# Set DATABASE_URL environment variable
export DATABASE_URL='your-supabase-connection-string'

# Run migration
psql "$DATABASE_URL" -f supabase/migrations/20251120000001_add_analytics_filters.sql
```

### Cách 3: Sử dụng Supabase Dashboard (Dễ nhất)

1. Mở Supabase Dashboard
2. Vào **SQL Editor**
3. Copy nội dung file: `supabase/migrations/20251120000001_add_analytics_filters.sql`
4. Paste và click **Run**

## Bước 2: Kiểm tra dữ liệu hiện tại

```bash
npx tsx scripts/check-analytics-data.ts
```

Script này sẽ:
- Kiểm tra số lượng evaluations trong database
- Test các RPC functions
- Hiển thị sample data nếu có

## Bước 3: Tạo dữ liệu mẫu (nếu cần)

Nếu chưa có dữ liệu, chạy script seed:

```bash
npx tsx scripts/seed-analytics-data.ts
```

Script này sẽ tạo:
- **50 candidates** mẫu từ nhiều nguồn khác nhau (LinkedIn, Indeed, Referral, etc.)
- **100-150 evaluations** với:
  - Các stage khác nhau: screening, interview_r1, interview_r2, final_decision
  - Các evaluation type: accept, reject, hold, forward
  - Các evaluator role: hr, interviewer, manager, director
  - Ratings ngẫu nhiên (1-5)
  - Rejection reasons và feedback

## Bước 4: Kiểm tra lại Analytics Dashboard

Sau khi seed data, reload trang Analytics Dashboard:

```
http://localhost:5173/analytics
```

Bạn sẽ thấy:
- **Recruitment Funnel**: Phân tích theo từng giai đoạn
- **Evaluator Performance**: So sánh hiệu suất theo vai trò
- **Rejection Analysis**: Top lý do từ chối
- **Source Quality**: ROI theo kênh tuyển dụng

## Các bộ lọc có sẵn

Dashboard mới có 4 bộ lọc:

1. **Khoảng thời gian**: 7 ngày, 30 ngày, 90 ngày, Tất cả
2. **Vai trò đánh giá**: HR, Interviewer, Manager, Director
3. **Giai đoạn đánh giá**: Screening, Interview R1, Interview R2, Final Decision
4. **Loại quyết định**: Accept, Reject, Hold, Forward

## Troubleshooting

### Migration lỗi

Nếu migration báo lỗi "function already exists", có thể RPC functions đã tồn tại. Bạn có thể:

1. Xóa các functions cũ trước:
```sql
DROP FUNCTION IF EXISTS get_recruitment_funnel_analytics CASCADE;
DROP FUNCTION IF EXISTS compare_evaluator_performance CASCADE;
DROP FUNCTION IF EXISTS get_rejection_analysis CASCADE;
DROP FUNCTION IF EXISTS get_candidate_quality_by_source CASCADE;
```

2. Chạy lại migration

### Seed script lỗi "No authenticated user"

Bạn cần đăng nhập vào ứng dụng trước khi chạy seed script:

1. Start dev server: `npm run dev`
2. Mở browser và login
3. Quay lại terminal và chạy seed script

### Dashboard vẫn trống sau khi seed

1. Kiểm tra console trong DevTools (F12)
2. Xem có lỗi từ RPC functions không
3. Chạy lại: `npx tsx scripts/check-analytics-data.ts`
4. Kiểm tra xem migration đã được apply chưa

## Sử dụng trong Production

Trong production, bạn không cần seed data. Dữ liệu sẽ tự động được tạo khi:

1. HR/Interviewer đánh giá candidates
2. Sử dụng tính năng "Candidate Evaluations" trong ứng dụng
3. Import dữ liệu từ hệ thống khác

## Scripts có sẵn

- `check-analytics-data.ts`: Kiểm tra data và test RPC functions
- `seed-analytics-data.ts`: Tạo dữ liệu mẫu
- `apply-analytics-migration.sh`: Script bash để apply migration

## Liên hệ

Nếu gặp vấn đề, tạo issue trên GitHub hoặc liên hệ team.

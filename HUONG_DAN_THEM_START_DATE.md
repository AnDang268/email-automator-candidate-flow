# Hướng dẫn thêm cột `start_date` vào bảng `applications`

## Vấn đề
Hệ thống báo lỗi: "column 'start_date' of relation 'applications' does not exist"

## Giải pháp

### Cách 1: Sử dụng Supabase Dashboard (Khuyến nghị)

1. Đăng nhập vào [Supabase Dashboard](https://supabase.com/dashboard)
2. Chọn project `gfsokdunlgahmjdarwaf`
3. Vào phần **SQL Editor**
4. Copy và paste nội dung file `add_start_date_simple.sql`:

```sql
-- Add start_date column if it doesn't exist
ALTER TABLE public.applications 
ADD COLUMN IF NOT EXISTS start_date TIMESTAMPTZ;

-- Add comment for documentation
COMMENT ON COLUMN public.applications.start_date IS 'Expected start date for accepted candidates. Minimum 7 days from application acceptance date.';

-- Verify the column was created
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'applications' 
AND column_name = 'start_date';
```

5. Nhấn **Run** để thực thi
6. Kiểm tra kết quả - bạn sẽ thấy dòng với `start_date | timestamp with time zone | YES`

### Cách 2: Sử dụng Migration File

Migration file đã được tạo sẵn: `supabase/migrations/20250729152211_ensure_start_date_column.sql`

Để áp dụng migration:

1. Cài đặt Supabase CLI (nếu chưa có)
2. Chạy lệnh:
```bash
supabase db push
```

### Cách 3: Sử dụng psql (Nếu có quyền truy cập database)

```bash
# Chạy script đã chuẩn bị sẵn
chmod +x apply_start_date_migration.sh
./apply_start_date_migration.sh
```

## Files đã tạo

1. `add_start_date_simple.sql` - SQL đơn giản để thực thi
2. `supabase/migrations/20250729152211_ensure_start_date_column.sql` - Migration file chính thức
3. `apply_start_date_migration.sh` - Script tự động áp dụng migration

## Xác minh

Sau khi thực hiện, bạn có thể xác minh cột đã được tạo bằng cách chạy:

```sql
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'applications' 
AND column_name = 'start_date';
```

Kết quả mong đợi:
```
column_name | data_type                 | is_nullable
start_date  | timestamp with time zone  | YES
```

## Lưu ý

- Cột `start_date` có kiểu `TIMESTAMPTZ` (timestamp with timezone)
- Cho phép giá trị NULL
- Được sử dụng để lưu ngày bắt đầu làm việc dự kiến cho ứng viên được chấp nhận
- Tối thiểu 7 ngày kể từ ngày chấp nhận đơn ứng tuyển
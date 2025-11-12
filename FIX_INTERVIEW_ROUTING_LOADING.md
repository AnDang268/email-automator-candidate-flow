# 🔧 Khắc phục lỗi không load được người phỏng vấn

## Vấn đề

Trang "Cấu hình Routing Phỏng vấn" không load được danh sách người phỏng vấn từ database.

## Nguyên nhân

1. **Schema bảng `company_contacts` không khớp**: Migration cũ dùng field `is_interviewer`, nhưng code query với `can_be_interviewer`
2. **Thiếu field `employee_code`**: Schema cũ không có field này
3. **Kiểu dữ liệu `department_id` không đúng**: Interface định nghĩa là `string` nhưng database là `integer`
4. **Bảng có thể đang trống**: Không có dữ liệu người phỏng vấn

## Các file đã sửa

### 1. Migration mới: `supabase/migrations/20251112000000_update_company_contacts_schema.sql`

Migration này cập nhật schema của bảng `company_contacts`:
- Thêm field `employee_code` (NOT NULL, UNIQUE)
- Thêm fields: `can_be_interviewer`, `can_be_hr_contact`, `can_send_emails`, `sort_order`, `extension`
- Migrate dữ liệu từ `is_interviewer` sang `can_be_interviewer`
- Thêm `department_id` (foreign key to departments table)
- Tạo các index cần thiết

### 2. Component: `src/components/InterviewRoutingConfig.tsx`

**Đã sửa:**
- Interface `Interviewer`: Đổi `department_id` từ `string | null` sang `number | null`
- Thêm field `can_be_interviewer: boolean` vào interface
- Cải thiện error handling và logging để dễ debug
- Thêm warning khi không tìm thấy dữ liệu
- Hiển thị chi tiết lỗi trong console

### 3. Seed data: `supabase/seed_company_contacts.sql`

Script để populate dữ liệu mẫu vào bảng `company_contacts` với 7 người phỏng vấn từ các phòng ban khác nhau.

## Cách khắc phục

### Bước 1: Apply migration mới

Có 2 cách:

**Cách 1: Reset local database (recommended for development)**
```bash
npx supabase db reset
```

**Cách 2: Chạy migration riêng lẻ**
```bash
# Apply migration
npx supabase db push

# Hoặc connect vào database và chạy file SQL
psql $DATABASE_URL < supabase/migrations/20251112000000_update_company_contacts_schema.sql
```

### Bước 2: Seed dữ liệu mẫu

```bash
# Chạy seed script
psql $DATABASE_URL < supabase/seed_company_contacts.sql
```

Hoặc dùng Supabase Studio:
1. Mở Supabase Studio (http://localhost:54323)
2. Vào tab SQL Editor
3. Copy nội dung file `supabase/seed_company_contacts.sql`
4. Paste vào editor và chạy

### Bước 3: Verify dữ liệu

Kiểm tra trong Supabase Studio hoặc chạy query:

```sql
SELECT
  employee_code,
  full_name,
  position_title,
  email,
  can_be_interviewer,
  is_active
FROM company_contacts
WHERE can_be_interviewer = true AND is_active = true
ORDER BY full_name;
```

Bạn sẽ thấy 7 người phỏng vấn:
- HR001: Trần Thùy Ngọc (Nhân viên Nhân sự)
- HR002: Nguyễn Văn An (Trưởng phòng Nhân sự)
- TECH001: Lê Minh Tuấn (Technical Lead)
- TECH002: Phạm Thị Hương (Senior Developer)
- TECH003: Hoàng Văn Nam (Senior Developer)
- MGR001: Nguyễn Thị Mai (Giám đốc Kỹ thuật)
- MGR002: Trần Văn Bình (Giám đốc Nhân sự)

### Bước 4: Test lại tính năng

1. Khởi động dev server (nếu chưa chạy):
```bash
npm run dev
```

2. Truy cập: http://localhost:5173/interview-routing

3. Kiểm tra:
   - Danh sách người phỏng vấn hiển thị đầy đủ
   - Có thể tick chọn người phỏng vấn cho từng vòng
   - Có thể search người phỏng vấn
   - Có thể lưu cấu hình

## Debug nếu vẫn còn lỗi

### Check console logs

Mở DevTools Console (F12) và xem logs:

```
🔍 Loading interviewers from company_contacts...
📋 Query filters: is_active=true, can_be_interviewer=true
✅ Query successful!
📊 Total records found: 7
📝 Sample data (first record): {...}
```

### Các lỗi thường gặp

**1. Error: relation "company_contacts" does not exist**
- Nguyên nhân: Migration chưa chạy
- Giải pháp: Chạy lại bước 1

**2. Error: column "can_be_interviewer" does not exist**
- Nguyên nhân: Migration cũ chưa được update
- Giải pháp: Chạy migration `20251112000000_update_company_contacts_schema.sql`

**3. Warning: Không tìm thấy người phỏng vấn nào**
- Nguyên nhân: Bảng trống hoặc không có record nào thỏa điều kiện
- Giải pháp: Chạy seed script (bước 2)

**4. Error: permission denied for table company_contacts**
- Nguyên nhân: RLS policy chặn query
- Giải pháp: Check RLS policies trong Supabase Studio

### Check RLS policies

```sql
-- List all policies
SELECT * FROM pg_policies WHERE tablename = 'company_contacts';

-- Ensure there's a SELECT policy allowing authenticated users
SELECT policyname, permissive, roles, qual, with_check
FROM pg_policies
WHERE tablename = 'company_contacts' AND cmd = 'SELECT';
```

## Production deployment

Khi deploy lên production, đảm bảo:

1. Apply migration lên production database
2. Chạy seed script với dữ liệu thực của công ty (không dùng data mẫu)
3. Update các employee_code, email, phone thật

## Liên hệ

Nếu vẫn gặp vấn đề, vui lòng cung cấp:
- Screenshot của console logs
- Screenshot của error message
- Output của query check dữ liệu

# 🚀 QUICK FIX: Webhook Constraint Error

## ⚡ Immediate Solution

**Vấn đề:** Lỗi Vietnamese "violates check constraint webhook_queue_operation_check"

**Nguyên nhân:** Constraint thiếu 2 operations: `SEND_PASSWORD` và `SEND_WELCOME`

## 🎯 3 Cách Fix (Chọn 1)

### 📝 Option 1: Copy-Paste SQL (Nhanh nhất)

Copy đoạn SQL này và chạy trực tiếp trong Supabase Dashboard hoặc database client:

```sql
-- Fix webhook constraint immediately
ALTER TABLE public.webhook_queue DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;
ALTER TABLE public.webhook_queue ALTER COLUMN operation TYPE varchar(100);
ALTER TABLE public.webhook_queue ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'));
```

### 🔧 Option 2: Chạy File SQL  

```bash
# Nếu có database connection
psql your_database_url -f fix_webhook_constraint_immediate.sql
```

### 📦 Option 3: Supabase Migration (Khi có Docker)

```bash
npx supabase db push
```

## ✅ Verification

Sau khi apply, test bằng cách chạy:

```sql
-- Test should work without error
INSERT INTO public.webhook_queue (table_name, operation, data, processed) 
VALUES ('test', 'SEND_PASSWORD', '{}', true);
DELETE FROM public.webhook_queue WHERE table_name = 'test';
```

## 🎉 Kết quả

- ✅ Không còn lỗi constraint violation  
- ✅ Candidate status update hoạt động bình thường
- ✅ Email automation works
- ✅ Support tất cả 9 operations

**Note:** Fix này an toàn và backward compatible! 🛡️
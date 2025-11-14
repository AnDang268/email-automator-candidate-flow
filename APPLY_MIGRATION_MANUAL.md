# ⚠️ QUAN TRỌNG: Apply Migration Manually

## Vấn đề
Lỗi: **"Could not find the 'auto_select_from_pool' column"**

Migration file đã có nhưng chưa được apply vào database.

## Giải pháp: Apply Migration qua Supabase Dashboard

### Bước 1: Mở Supabase Dashboard
1. Vào https://supabase.com/dashboard
2. Chọn project: `email-automator-candidate-flow`
3. Vào **SQL Editor** (ở sidebar trái)

### Bước 2: Chạy SQL Migration
Copy toàn bộ SQL dưới đây và paste vào SQL Editor, sau đó click **Run**:

```sql
-- Migration: Add interviewer pool assignment to routing rules
-- Purpose: Allow assigning specific interviewers to interview rounds in routing templates

-- Add assigned_interviewer_ids column to interview_routing_rules
-- This allows restricting which interviewers can handle this round
ALTER TABLE interview_routing_rules
ADD COLUMN IF NOT EXISTS assigned_interviewer_ids UUID[] DEFAULT '{}';

-- Add flag to control whether to auto-select from the assigned pool
ALTER TABLE interview_routing_rules
ADD COLUMN IF NOT EXISTS auto_select_from_pool BOOLEAN DEFAULT true;

-- Add comments
COMMENT ON COLUMN interview_routing_rules.assigned_interviewer_ids IS 'Array of company_contacts IDs who are allowed to interview for this round. Empty = use role-based matching.';
COMMENT ON COLUMN interview_routing_rules.auto_select_from_pool IS 'If true, auto-select least busy interviewer from assigned pool. If false, user must manually select.';

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_interview_routing_rules_assigned_interviewers
ON interview_routing_rules USING GIN (assigned_interviewer_ids);
```

### Bước 3: Verify Migration
Chạy SQL này để kiểm tra:

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'interview_routing_rules'
  AND column_name IN ('assigned_interviewer_ids', 'auto_select_from_pool')
ORDER BY column_name;
```

**Expected result:**
```
column_name                | data_type      | is_nullable
---------------------------+----------------+-------------
assigned_interviewer_ids   | ARRAY          | YES
auto_select_from_pool      | boolean        | YES
```

### Bước 4: Test
Sau khi apply migration:
1. Reload trang Routing Template Management
2. Thử sửa một round
3. Kiểm tra xem còn lỗi 400 Bad Request không

## Nguồn Migration File
File: `supabase/migrations/20251115000000_add_interviewer_pool_to_routing_rules.sql`

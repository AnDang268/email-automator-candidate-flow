-- =====================================================
-- THÊM NGƯỜI PHỎNG VẤN VÀO HỆ THỐNG
-- =====================================================

-- Bước 1: Kiểm tra hiện tại có bao nhiêu người phỏng vấn
SELECT
  cc.id,
  cc.full_name,
  cc.email,
  cc.position_title,
  d.name as department,
  cc.can_be_interviewer,
  cc.is_active
FROM company_contacts cc
LEFT JOIN departments d ON d.id = cc.department_id
WHERE cc.can_be_interviewer = true
ORDER BY d.name, cc.full_name;

-- Kết quả hiện tại: Chỉ có 1 người (Phạm Võ Thanh Duy)

-- =====================================================
-- Bước 2: Xem tất cả nhân viên hiện có (chưa phải interviewer)
-- =====================================================
SELECT
  cc.id,
  cc.full_name,
  cc.email,
  cc.position_title,
  d.name as department,
  cc.can_be_interviewer,
  cc.is_active
FROM company_contacts cc
LEFT JOIN departments d ON d.id = cc.department_id
WHERE cc.is_active = true
ORDER BY d.name, cc.full_name;

-- =====================================================
-- Bước 3: SET người có sẵn thành interviewer
-- =====================================================
-- Cách 1: Set TẤT CẢ nhân viên active thành interviewer
UPDATE company_contacts
SET can_be_interviewer = true
WHERE is_active = true;

-- Cách 2: Set theo department cụ thể (ví dụ Marketing)
UPDATE company_contacts
SET can_be_interviewer = true
WHERE department_id = (
  SELECT id FROM departments WHERE name ILIKE '%marketing%'
)
AND is_active = true;

-- Cách 3: Set theo danh sách ID cụ thể
UPDATE company_contacts
SET can_be_interviewer = true
WHERE id IN (
  'uuid-1',
  'uuid-2',
  'uuid-3'
);

-- =====================================================
-- Bước 4: THÊM người phỏng vấn MỚI (nếu chưa có trong company_contacts)
-- =====================================================

-- 4.1: Lấy department_id của Marketing
SELECT id, name FROM departments WHERE name ILIKE '%marketing%';
-- Giả sử Marketing department_id = 1

-- 4.2: Thêm người mới
INSERT INTO company_contacts (
  full_name,
  email,
  position_title,
  department_id,
  can_be_interviewer,
  is_active,
  created_at,
  updated_at
) VALUES
  -- Marketing Interviewers
  ('Nguyễn Văn A', 'nguyenvana@kienthanhtin.com', 'Marketing Manager', 1, true, true, NOW(), NOW()),
  ('Trần Thị B', 'tranthib@kienthanhtin.com', 'Senior Marketing Executive', 1, true, true, NOW(), NOW()),
  ('Lê Văn C', 'levanc@kienthanhtin.com', 'Marketing Coordinator', 1, true, true, NOW(), NOW()),

  -- HR Interviewers
  ('Phạm Thị D', 'phamthid@kienthanhtin.com', 'HR Manager', 2, true, true, NOW(), NOW()),
  ('Hoàng Văn E', 'hoangvane@kienthanhtin.com', 'HR Executive', 2, true, true, NOW(), NOW()),

  -- Technical Interviewers
  ('Vũ Thị F', 'vuthif@kienthanhtin.com', 'Tech Lead', 3, true, true, NOW(), NOW()),
  ('Đỗ Văn G', 'dovang@kienthanhtin.com', 'Senior Developer', 3, true, true, NOW(), NOW());

-- =====================================================
-- Bước 5: Verify kết quả
-- =====================================================
SELECT
  d.name as department,
  COUNT(*) as interviewer_count,
  STRING_AGG(cc.full_name, ', ') as interviewers
FROM company_contacts cc
LEFT JOIN departments d ON d.id = cc.department_id
WHERE cc.can_be_interviewer = true
  AND cc.is_active = true
GROUP BY d.name
ORDER BY interviewer_count DESC;

-- Kết quả mong muốn: Thấy nhiều department với nhiều người phỏng vấn

-- =====================================================
-- HƯỚNG DẪN SỬ DỤNG
-- =====================================================
/*
1. Copy SQL từ Bước 1 → Chạy trong Supabase SQL Editor
   → Xem hiện tại có bao nhiêu người

2. Copy SQL từ Bước 2 → Chạy
   → Xem tất cả nhân viên có sẵn

3. Chọn 1 trong 3 cách ở Bước 3:
   - Cách 1: Set TẤT CẢ → Nhanh nhất
   - Cách 2: Set theo department → An toàn hơn
   - Cách 3: Set theo ID cụ thể → Chính xác nhất

4. Nếu không có đủ người, chạy Bước 4 để thêm người mới
   (Nhớ đổi email và tên cho phù hợp)

5. Chạy Bước 5 để verify

6. Reload trang Routing Template Management và test lại
*/

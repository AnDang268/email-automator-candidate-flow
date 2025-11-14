# 🚀 HƯỚNG DẪN FIX NGAY: Marketing 5 Rounds

## Vấn đề hiện tại
Form đánh giá ứng viên Marketing đang hiển thị **4 vòng** thay vì **5 vòng** vì migration chưa được apply vào database.

## ✅ Cách Fix Ngay (2 phút)

### Bước 1: Truy cập Supabase Dashboard
1. Đăng nhập vào: https://supabase.com/dashboard
2. Chọn project: **gfsokdunlgahmjdarwaf**
3. Vào menu **SQL Editor** (biểu tượng </> ở sidebar trái)

### Bước 2: Chạy SQL Script
1. Click **New query**
2. Copy toàn bộ nội dung bên dưới và paste vào editor:

```sql
-- ============================================================================
-- FIX: Apply Marketing 5-round routing template
-- ============================================================================

DO $$
DECLARE
  dept_id INTEGER;
  template_id UUID;
  existing_template_id UUID;
BEGIN
  RAISE NOTICE '🚀 Applying Marketing 5-round fix...';

  -- Find Marketing department
  SELECT id INTO dept_id
  FROM departments
  WHERE name ILIKE '%marketing%' OR code ILIKE '%MKT%'
  LIMIT 1;

  IF dept_id IS NULL THEN
    RAISE EXCEPTION '❌ Marketing department not found!';
  END IF;

  RAISE NOTICE '✅ Found Marketing department (ID: %)', dept_id;

  -- Check if template exists
  SELECT id INTO existing_template_id
  FROM routing_templates
  WHERE department_id = dept_id AND is_active = true
  LIMIT 1;

  IF existing_template_id IS NOT NULL THEN
    RAISE NOTICE 'Updating existing template: %', existing_template_id;
    template_id := existing_template_id;

    -- Delete old rules
    DELETE FROM interview_routing_rules
    WHERE routing_template_id = template_id;
  ELSE
    RAISE NOTICE 'Creating new template';
    template_id := gen_random_uuid();

    -- Create template
    INSERT INTO routing_templates (id, name, description, department_id, is_active)
    VALUES (
      template_id,
      'Route tuyển dụng Marketing',
      'Quy trình phỏng vấn cho bộ phận Marketing - 5 vòng chuyên sâu',
      dept_id,
      true
    );
  END IF;

  -- Create 5 rounds
  INSERT INTO interview_routing_rules (
    routing_template_id,
    stage,
    stage_name,
    next_stage,
    requires_interviewer,
    default_roles,
    min_interviewers,
    max_interviewers,
    auto_assign,
    display_order,
    is_final_stage,
    is_active,
    department_id
  )
  VALUES
    (template_id, 'screening', 'Sàng lọc CV', 'phone_interview', false, '["hr"]'::jsonb, 1, 1, false, 1, false, true, dept_id),
    (template_id, 'phone_interview', 'Phỏng vấn qua điện thoại', 'interview_r1', true, '["hr"]'::jsonb, 1, 1, true, 2, false, true, dept_id),
    (template_id, 'interview_r1', 'Phỏng vấn chuyên môn Marketing', 'interview_r2', true, '["marketing_manager"]'::jsonb, 1, 2, true, 3, false, true, dept_id),
    (template_id, 'interview_r2', 'Phỏng vấn với Giám đốc Marketing', 'final_decision', true, '["director"]'::jsonb, 1, 1, false, 4, false, true, dept_id),
    (template_id, 'final_decision', 'Quyết định tuyển dụng', NULL, false, '["hr_manager"]'::jsonb, 1, 1, false, 5, true, true, dept_id);

  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '✅ SUCCESS! Marketing now has 5 rounds:';
  RAISE NOTICE '   1. Sàng lọc CV';
  RAISE NOTICE '   2. Phỏng vấn qua điện thoại';
  RAISE NOTICE '   3. Phỏng vấn chuyên môn Marketing';
  RAISE NOTICE '   4. Phỏng vấn với Giám đốc Marketing';
  RAISE NOTICE '   5. Quyết định tuyển dụng';
  RAISE NOTICE '=================================================================';
END $$;
```

3. Click **Run** (hoặc nhấn Ctrl+Enter)
4. Kiểm tra kết quả trong tab **Messages** phía dưới

### Bước 3: Verify Fix
Chạy query này để verify:

```sql
SELECT
  rt.name as template_name,
  d.name as department,
  COUNT(irr.id) as round_count
FROM routing_templates rt
JOIN departments d ON rt.department_id = d.id
LEFT JOIN interview_routing_rules irr ON irr.routing_template_id = rt.id
WHERE d.name ILIKE '%marketing%' AND rt.is_active = true
GROUP BY rt.id, rt.name, d.name;
```

Kết quả phải có: `round_count = 5`

### Bước 4: Refresh Browser
1. Quay lại trang web
2. Nhấn **F5** hoặc **Ctrl+R** để refresh
3. Mở form đánh giá ứng viên **Dương Lê Yến Ngọc**
4. Bây giờ sẽ thấy **5 vòng**:
   - ✅ Sàng lọc CV
   - ✅ Phỏng vấn qua điện thoại
   - ✅ Phỏng vấn chuyên môn Marketing
   - ✅ Phỏng vấn với Giám đốc Marketing
   - ✅ Quyết định tuyển dụng

## ⚠️ Lưu ý

- Fix này chỉ áp dụng cho **department Marketing**
- Các department khác vẫn giữ nguyên flow cũ
- Nếu gặp lỗi "Marketing department not found", cần tạo department Marketing trước

## 🐛 Nếu vẫn không fix được

Liên hệ để được support thêm hoặc check console logs trong browser (F12 → Console tab) để xem lỗi gì.

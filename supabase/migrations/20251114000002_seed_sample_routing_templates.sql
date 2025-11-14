-- Migration: Seed sample routing templates
-- Purpose: Create example routing templates for different departments

-- ============================================================================
-- 1. Create default routing template (applies to all departments)
-- ============================================================================

INSERT INTO routing_templates (id, name, description, department_id, is_active)
VALUES (
  'default-template-00000000000',
  'Route mặc định - 4 vòng',
  'Quy trình phỏng vấn chuẩn với 4 vòng: Screening, Interview R1, Interview R2, Final Decision',
  NULL,  -- NULL means applies to all departments
  true
)
ON CONFLICT (id) DO NOTHING;

-- Create routing rules for default template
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
  is_active
)
VALUES
  (
    'default-template-00000000000',
    'screening',
    'Sàng lọc CV',
    'interview_r1',
    false,
    '["hr", "recruiter"]'::jsonb,
    1,
    1,
    false,
    1,
    false,
    true
  ),
  (
    'default-template-00000000000',
    'interview_r1',
    'Phỏng vấn vòng 1',
    'interview_r2',
    true,
    '["technical_lead", "manager"]'::jsonb,
    1,
    2,
    true,
    2,
    false,
    true
  ),
  (
    'default-template-00000000000',
    'interview_r2',
    'Phỏng vấn vòng 2',
    'final_decision',
    true,
    '["director", "manager"]'::jsonb,
    1,
    2,
    false,
    3,
    false,
    true
  ),
  (
    'default-template-00000000000',
    'final_decision',
    'Quyết định cuối',
    NULL,
    false,
    '["hr_manager", "director"]'::jsonb,
    1,
    1,
    false,
    4,
    true,
    true
  )
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 2. Create routing template for "Kho" department (if exists)
-- ============================================================================

DO $$
DECLARE
  dept_id INTEGER;
  template_id UUID;
BEGIN
  -- Find "Kho" department
  SELECT id INTO dept_id
  FROM departments
  WHERE name ILIKE '%kho%' OR code ILIKE '%kho%'
  LIMIT 1;

  IF dept_id IS NOT NULL THEN
    -- Generate UUID for template
    template_id := gen_random_uuid();

    -- Create routing template for Kho
    INSERT INTO routing_templates (id, name, description, department_id, is_active)
    VALUES (
      template_id,
      'Route tuyển dụng Kho',
      'Quy trình phỏng vấn cho bộ phận Kho - 3 vòng đơn giản',
      dept_id,
      true
    )
    ON CONFLICT DO NOTHING;

    -- Create routing rules for Kho template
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
      (
        template_id,
        'screening',
        'Sàng lọc CV',
        'interview_r1',
        false,
        '["hr"]'::jsonb,
        1,
        1,
        false,
        1,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'interview_r1',
        'Phỏng vấn với Trưởng phòng Kho',
        'final_decision',
        true,
        '["manager", "warehouse_manager"]'::jsonb,
        1,
        1,
        true,
        2,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'final_decision',
        'Quyết định tuyển dụng',
        NULL,
        false,
        '["hr_manager", "director"]'::jsonb,
        1,
        1,
        false,
        3,
        true,
        true,
        dept_id
      )
    ON CONFLICT DO NOTHING;

    RAISE NOTICE 'Created routing template for Kho department (ID: %)', dept_id;
  ELSE
    RAISE NOTICE 'Kho department not found, skipping...';
  END IF;
END $$;

-- ============================================================================
-- 3. Create routing template for "Marketing" department (if exists)
-- ============================================================================

DO $$
DECLARE
  dept_id INTEGER;
  template_id UUID;
BEGIN
  -- Find "Marketing" department
  SELECT id INTO dept_id
  FROM departments
  WHERE name ILIKE '%marketing%' OR code ILIKE '%marketing%'
  LIMIT 1;

  IF dept_id IS NOT NULL THEN
    -- Generate UUID for template
    template_id := gen_random_uuid();

    -- Create routing template for Marketing
    INSERT INTO routing_templates (id, name, description, department_id, is_active)
    VALUES (
      template_id,
      'Route tuyển dụng Marketing',
      'Quy trình phỏng vấn cho bộ phận Marketing - 5 vòng chuyên sâu',
      dept_id,
      true
    )
    ON CONFLICT DO NOTHING;

    -- Create routing rules for Marketing template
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
      (
        template_id,
        'screening',
        'Sàng lọc CV',
        'phone_interview',
        false,
        '["hr", "recruiter"]'::jsonb,
        1,
        1,
        false,
        1,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'phone_interview',
        'Phỏng vấn qua điện thoại',
        'interview_r1',
        true,
        '["hr", "marketing_manager"]'::jsonb,
        1,
        1,
        true,
        2,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'interview_r1',
        'Phỏng vấn chuyên môn Marketing',
        'interview_r2',
        true,
        '["marketing_manager", "marketing_lead"]'::jsonb,
        1,
        2,
        true,
        3,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'interview_r2',
        'Phỏng vấn với Giám đốc Marketing',
        'final_decision',
        true,
        '["director", "marketing_director"]'::jsonb,
        1,
        1,
        false,
        4,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'final_decision',
        'Quyết định tuyển dụng',
        NULL,
        false,
        '["hr_manager", "director"]'::jsonb,
        1,
        1,
        false,
        5,
        true,
        true,
        dept_id
      )
    ON CONFLICT DO NOTHING;

    RAISE NOTICE 'Created routing template for Marketing department (ID: %)', dept_id;
  ELSE
    RAISE NOTICE 'Marketing department not found, skipping...';
  END IF;
END $$;

-- ============================================================================
-- 4. Create routing template for "IT" department (if exists)
-- ============================================================================

DO $$
DECLARE
  dept_id INTEGER;
  template_id UUID;
BEGIN
  -- Find "IT" department
  SELECT id INTO dept_id
  FROM departments
  WHERE name ILIKE '%IT%' OR name ILIKE '%công nghệ thông tin%'
  LIMIT 1;

  IF dept_id IS NOT NULL THEN
    -- Generate UUID for template
    template_id := gen_random_uuid();

    -- Create routing template for IT
    INSERT INTO routing_templates (id, name, description, department_id, is_active)
    VALUES (
      template_id,
      'Route tuyển dụng IT',
      'Quy trình phỏng vấn cho bộ phận IT - 5 vòng chuyên sâu',
      dept_id,
      true
    )
    ON CONFLICT DO NOTHING;

    -- Create routing rules for IT template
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
      (
        template_id,
        'screening',
        'Sàng lọc CV',
        'technical_test',
        false,
        '["hr", "recruiter"]'::jsonb,
        1,
        1,
        false,
        1,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'technical_test',
        'Bài test kỹ thuật',
        'interview_r1',
        false,
        '["technical_lead"]'::jsonb,
        1,
        1,
        false,
        2,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'interview_r1',
        'Phỏng vấn kỹ thuật',
        'interview_r2',
        true,
        '["technical_lead", "senior_developer"]'::jsonb,
        1,
        2,
        true,
        3,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'interview_r2',
        'Phỏng vấn văn hóa công ty',
        'final_decision',
        true,
        '["manager", "hr_manager"]'::jsonb,
        1,
        2,
        false,
        4,
        false,
        true,
        dept_id
      ),
      (
        template_id,
        'final_decision',
        'Quyết định tuyển dụng',
        NULL,
        false,
        '["director", "cto"]'::jsonb,
        1,
        1,
        false,
        5,
        true,
        true,
        dept_id
      )
    ON CONFLICT DO NOTHING;

    RAISE NOTICE 'Created routing template for IT department (ID: %)', dept_id;
  ELSE
    RAISE NOTICE 'IT department not found, skipping...';
  END IF;
END $$;

-- ============================================================================
-- Summary
-- ============================================================================

-- Display summary
DO $$
DECLARE
  template_count INTEGER;
  rule_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO template_count FROM routing_templates WHERE is_active = true;
  SELECT COUNT(*) INTO rule_count FROM interview_routing_rules WHERE is_active = true;

  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE 'Routing Template Seed Summary:';
  RAISE NOTICE '  - Active routing templates: %', template_count;
  RAISE NOTICE '  - Active routing rules: %', rule_count;
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
END $$;

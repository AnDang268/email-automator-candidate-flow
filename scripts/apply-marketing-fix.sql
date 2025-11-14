-- MANUAL FIX: Apply Marketing 5-round routing template immediately
-- Run this directly in Supabase SQL Editor if migration hasn't been applied

-- This is the content of migration 20251114130000_ensure_marketing_routing_template.sql
-- Running it manually will fix the issue immediately

DO $$
DECLARE
  dept_id INTEGER;
  template_id UUID;
  existing_template_id UUID;
BEGIN
  RAISE NOTICE '🔧 Applying Marketing 5-round routing template fix...';
  RAISE NOTICE '';

  -- Find Marketing department
  SELECT id INTO dept_id
  FROM departments
  WHERE name ILIKE '%marketing%' OR code ILIKE '%MKT%' OR code ILIKE '%marketing%'
  LIMIT 1;

  IF dept_id IS NULL THEN
    RAISE EXCEPTION '❌ Marketing department not found! Please create Marketing department first.';
  END IF;

  RAISE NOTICE '✅ Found Marketing department (ID: %)', dept_id;

  -- Check if Marketing routing template already exists
  SELECT id INTO existing_template_id
  FROM routing_templates
  WHERE department_id = dept_id AND is_active = true
  LIMIT 1;

  IF existing_template_id IS NOT NULL THEN
    RAISE NOTICE 'ℹ️  Marketing routing template exists (ID: %)', existing_template_id;
    RAISE NOTICE '   Updating and recreating rounds...';
    template_id := existing_template_id;

    -- Update existing template
    UPDATE routing_templates
    SET
      name = 'Route tuyển dụng Marketing',
      description = 'Quy trình phỏng vấn cho bộ phận Marketing - 5 vòng chuyên sâu',
      updated_at = NOW()
    WHERE id = template_id;

    -- Delete old routing rules to recreate them
    DELETE FROM interview_routing_rules
    WHERE routing_template_id = template_id;

    RAISE NOTICE '   Deleted old routing rules';
  ELSE
    -- Generate new UUID for template
    template_id := gen_random_uuid();
    RAISE NOTICE '✅ Creating new Marketing routing template (ID: %)', template_id;

    -- Create new routing template for Marketing
    INSERT INTO routing_templates (id, name, description, department_id, is_active)
    VALUES (
      template_id,
      'Route tuyển dụng Marketing',
      'Quy trình phỏng vấn cho bộ phận Marketing - 5 vòng chuyên sâu',
      dept_id,
      true
    );
  END IF;

  -- Create routing rules for Marketing template (5 rounds)
  RAISE NOTICE '   Creating 5 interview rounds...';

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
    -- Round 1: Screening CV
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
    -- Round 2: Phone Interview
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
    -- Round 3: Technical Marketing Interview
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
    -- Round 4: Interview with Marketing Director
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
    -- Round 5: Final Decision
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
    );

  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '✅ Marketing Routing Template Fix Applied Successfully!';
  RAISE NOTICE '   - Template ID: %', template_id;
  RAISE NOTICE '   - Department ID: %', dept_id;
  RAISE NOTICE '   - Interview Rounds: 5';
  RAISE NOTICE '';
  RAISE NOTICE '   Interview Flow:';
  RAISE NOTICE '     1. Sàng lọc CV';
  RAISE NOTICE '     2. Phỏng vấn qua điện thoại';
  RAISE NOTICE '     3. Phỏng vấn chuyên môn Marketing';
  RAISE NOTICE '     4. Phỏng vấn với Giám đốc Marketing';
  RAISE NOTICE '     5. Quyết định tuyển dụng';
  RAISE NOTICE '';
  RAISE NOTICE '   ✅ Refresh the evaluation form to see 5 rounds!';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
END $$;

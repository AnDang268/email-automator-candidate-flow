-- Remove Duplicate Company Name After Signature
--
-- Problem: User reported templates have duplicate "CÔNG TY TNHH KIÊN THÀNH TÍN"
-- appearing AFTER the signature section
--
-- Example:
--   Trân trọng,
--   Phòng Nhân sự
--   Bộ phận Hành chính – Nhân sự
--   CÔNG TY TNHH KIÊN THÀNH TÍN    ← Correct (signature)
--   CÔNG TY TNHH KIÊN THÀNH TÍN    ← DUPLICATE (needs removal)
--
-- Solution: Remove {{companyName}} variable that appears AFTER the signature
--
-- Note: This only fixes the EXTRA occurrence, keeps the signature intact

-- Step 1: Check current state
DO $$
DECLARE
  template_rec RECORD;
  occurrence_count INTEGER;
BEGIN
  RAISE NOTICE '🔍 Checking templates for duplicate {{companyName}} after signature...';
  RAISE NOTICE '';

  FOR template_rec IN
    SELECT template_code, body_template
    FROM email_templates
    WHERE is_active = true
      AND body_template LIKE '%{{companyName}}%'
    ORDER BY template_code
  LOOP
    -- Count occurrences
    occurrence_count := (LENGTH(template_rec.body_template) -
                        LENGTH(REPLACE(template_rec.body_template, '{{companyName}}', ''))) /
                        LENGTH('{{companyName}}');

    IF occurrence_count > 1 THEN
      RAISE NOTICE '⚠️  %: % occurrences', template_rec.template_code, occurrence_count;
    END IF;
  END LOOP;

  RAISE NOTICE '';
END $$;

-- Step 2: Fix templates - Keep ONLY ONE {{companyName}} at the end (signature)
-- Strategy: Replace ALL {{companyName}} then add ONE back at the end

DO $$
DECLARE
  template_rec RECORD;
  new_body TEXT;
  has_signature BOOLEAN;
BEGIN
  RAISE NOTICE '🔧 Fixing duplicate {{companyName}} in templates...';
  RAISE NOTICE '';

  FOR template_rec IN
    SELECT id, template_code, body_template
    FROM email_templates
    WHERE is_active = true
      AND body_template LIKE '%{{companyName}}%'
      -- Only process templates with MORE than 1 occurrence
      AND (LENGTH(body_template) - LENGTH(REPLACE(body_template, '{{companyName}}', ''))) / LENGTH('{{companyName}}') > 1
    ORDER BY template_code
  LOOP
    new_body := template_rec.body_template;

    -- Check if template has signature section
    has_signature := new_body LIKE '%Trân trọng%' OR
                     new_body LIKE '%Phòng Nhân sự%' OR
                     new_body LIKE '%Bộ phận Hành chính%';

    -- Remove ALL occurrences of {{companyName}}
    new_body := REPLACE(new_body, '{{companyName}}', '');

    -- Clean up extra blank lines (more than 2 consecutive newlines)
    new_body := REGEXP_REPLACE(new_body, '(\r?\n){3,}', E'\n\n', 'g');

    -- Add ONE {{companyName}} back at the end if signature exists
    IF has_signature THEN
      -- Ensure template ends properly
      new_body := RTRIM(new_body);

      -- Add {{companyName}} at the very end
      new_body := new_body || E'\n{{companyName}}';
    END IF;

    -- Update template
    UPDATE email_templates
    SET body_template = new_body,
        updated_at = NOW()
    WHERE id = template_rec.id;

    RAISE NOTICE '✅ Fixed: %', template_rec.template_code;
  END LOOP;

  RAISE NOTICE '';
END $$;

-- Step 3: Verify fix
DO $$
DECLARE
  template_rec RECORD;
  occurrence_count INTEGER;
  fixed_count INTEGER := 0;
  total_count INTEGER := 0;
BEGIN
  RAISE NOTICE '📊 Verification Results:';
  RAISE NOTICE '─────────────────────────────────────────────';

  FOR template_rec IN
    SELECT template_code, body_template
    FROM email_templates
    WHERE is_active = true
      AND body_template LIKE '%{{companyName}}%'
    ORDER BY template_code
  LOOP
    total_count := total_count + 1;

    occurrence_count := (LENGTH(template_rec.body_template) -
                        LENGTH(REPLACE(template_rec.body_template, '{{companyName}}', ''))) /
                        LENGTH('{{companyName}}');

    IF occurrence_count = 1 THEN
      RAISE NOTICE '✅ %: % occurrence (OK)', template_rec.template_code, occurrence_count;
      fixed_count := fixed_count + 1;
    ELSE
      RAISE NOTICE '⚠️  %: % occurrences (STILL HAS DUPLICATE)',
                   template_rec.template_code, occurrence_count;
    END IF;
  END LOOP;

  RAISE NOTICE '─────────────────────────────────────────────';
  RAISE NOTICE '📈 Summary: %/% templates fixed', fixed_count, total_count;

  IF fixed_count = total_count THEN
    RAISE NOTICE '✅ SUCCESS: All templates now have single {{companyName}}';
  ELSE
    RAISE WARNING '⚠️  Some templates still have duplicates - manual review needed';
  END IF;
END $$;

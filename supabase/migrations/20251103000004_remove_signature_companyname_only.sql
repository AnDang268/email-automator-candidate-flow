-- Remove {{companyName}} from Signature Section Only
--
-- Problem: Email templates have {{companyName}} in signature section, but
-- the email system automatically adds HTML signature with full company info
-- (including company name, tax ID, phone). This causes duplicate company name.
--
-- Example of current issue:
--   Template ends with:
--   Trân trọng,
--   Phòng Nhân sự
--   Bộ phận Hành chính – Nhân sự
--   {{companyName}}  ← From template
--
--   Then HTML signature is appended:
--   CÔNG TY TNHH KIÊN THÀNH TÍN  ← From auto-generated HTML signature
--   Địa chỉ: ...
--   MST: 0311814107
--   ĐT: (028) 3751 9135
--
--   Result: Company name appears TWICE consecutively
--
-- Solution: Remove {{companyName}} from END of templates (signature section)
-- Keep {{companyName}} in BODY where it's used naturally in sentences
--
-- Template should end with:
--   Trân trọng,
--
--   Phòng Nhân sự
--   Bộ phận Hành chính – Nhân sự
--
-- (No {{companyName}} - HTML signature will add it automatically)

-- Step 1: Check current state
DO $$
DECLARE
  template_rec RECORD;
  occurrence_count INTEGER;
BEGIN
  RAISE NOTICE '🔍 Checking templates for {{companyName}} in signature section...';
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

    -- Check if last 100 chars contain {{companyName}} (signature section)
    IF RIGHT(template_rec.body_template, 100) LIKE '%{{companyName}}%' THEN
      RAISE NOTICE '⚠️  %: % total, signature has {{companyName}}',
                   template_rec.template_code, occurrence_count;
    ELSE
      RAISE NOTICE '✅ %: % total, no {{companyName}} in signature',
                   template_rec.template_code, occurrence_count;
    END IF;
  END LOOP;

  RAISE NOTICE '';
END $$;

-- Step 2: Remove {{companyName}} from signature section only
-- Strategy: If last occurrence is after "Phòng Nhân sự", remove it

DO $$
DECLARE
  template_rec RECORD;
  new_body TEXT;
  last_pos INTEGER;
  before_last TEXT;
  after_last TEXT;
  updated_count INTEGER := 0;
BEGIN
  RAISE NOTICE '🔧 Removing {{companyName}} from signature sections...';
  RAISE NOTICE '';

  FOR template_rec IN
    SELECT id, template_code, body_template
    FROM email_templates
    WHERE is_active = true
      AND body_template LIKE '%{{companyName}}%'
    ORDER BY template_code
  LOOP
    new_body := template_rec.body_template;

    -- Find position of "Phòng Nhân sự" (signature marker)
    last_pos := POSITION('Phòng Nhân sự' IN new_body);

    IF last_pos > 0 THEN
      -- Get text after "Phòng Nhân sự"
      after_last := SUBSTRING(new_body FROM last_pos);

      -- Check if there's {{companyName}} after "Phòng Nhân sự"
      IF after_last LIKE '%{{companyName}}%' THEN
        -- Remove {{companyName}} from signature section
        after_last := REPLACE(after_last, '{{companyName}}', '');

        -- Reconstruct template
        before_last := SUBSTRING(new_body FROM 1 FOR last_pos - 1);
        new_body := before_last || after_last;

        -- Clean up extra blank lines
        new_body := REGEXP_REPLACE(new_body, '(\r?\n){3,}', E'\n\n', 'g');
        new_body := RTRIM(new_body);

        -- Update template
        UPDATE email_templates
        SET body_template = new_body,
            updated_at = NOW()
        WHERE id = template_rec.id;

        updated_count := updated_count + 1;
        RAISE NOTICE '✅ Fixed: % (removed signature {{companyName}})', template_rec.template_code;
      ELSE
        RAISE NOTICE '⏭️  Skipped: % (no {{companyName}} in signature)', template_rec.template_code;
      END IF;
    ELSE
      RAISE NOTICE '⏭️  Skipped: % (no signature section found)', template_rec.template_code;
    END IF;
  END LOOP;

  RAISE NOTICE '';
  RAISE NOTICE '📊 Updated % template(s)', updated_count;
  RAISE NOTICE '';
END $$;

-- Step 3: Verify fix
DO $$
DECLARE
  template_rec RECORD;
  occurrence_count INTEGER;
  body_count INTEGER;
  signature_count INTEGER;
  signature_section TEXT;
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
    -- Total occurrences
    occurrence_count := (LENGTH(template_rec.body_template) -
                        LENGTH(REPLACE(template_rec.body_template, '{{companyName}}', ''))) /
                        LENGTH('{{companyName}}');

    -- Check signature section (last 150 chars)
    signature_section := RIGHT(template_rec.body_template, 150);
    signature_count := (LENGTH(signature_section) -
                       LENGTH(REPLACE(signature_section, '{{companyName}}', ''))) /
                       LENGTH('{{companyName}}');

    body_count := occurrence_count - signature_count;

    IF signature_count = 0 THEN
      RAISE NOTICE '✅ %: % in body, 0 in signature (FIXED)',
                   template_rec.template_code, body_count;
    ELSE
      RAISE NOTICE '⚠️  %: % in body, % in signature (STILL HAS ISSUE)',
                   template_rec.template_code, body_count, signature_count;
    END IF;
  END LOOP;

  RAISE NOTICE '─────────────────────────────────────────────';
  RAISE NOTICE '✅ All templates should have 0 {{companyName}} in signature section';
  RAISE NOTICE '✅ HTML signature will automatically add company name with contact info';
END $$;

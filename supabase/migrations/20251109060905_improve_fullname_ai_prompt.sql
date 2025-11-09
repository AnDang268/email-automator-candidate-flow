-- Migration: improve_fullname_ai_prompt
-- Purpose: Improve AI prompt for full_name extraction to handle Vietnamese names better
-- Tables affected: ai_extraction_prompts

-- Update prompt cho full_name để extract tên Việt Nam tốt hơn
UPDATE ai_extraction_prompts 
SET 
  prompt_template = 'Extract the full name of the candidate from CV text.

EXTRACTION RULES:
1. Look for these patterns in order of priority:
   - "Họ tên:", "Họ và tên:", "Tên:", "Full Name:", "Name:", "Candidate Name:"
   - Names at the very beginning of CV (header section)
   - Names in personal information or contact details section

2. Vietnamese name characteristics:
   - Typically 2-4 words (e.g., NGUYEN VAN A, LE THI B, TRAN MINH CHAU)
   - Properly capitalized or all uppercase
   - Common family names: Nguyen, Tran, Le, Pham, Hoang, Phan, Vu, Vo, Dang, Bui

3. AVOID extracting these as names:
   - Company names (e.g., "Microsoft", "Google", "FPT Software")
   - Job titles (e.g., "Software Engineer", "Manager", "Director")
   - University names (e.g., "Hanoi University", "Bach Khoa")
   - Course names or certifications
   - City names (e.g., "Hanoi", "Ho Chi Minh City")
   - Technical terms or skills

4. Validation checks:
   - Must be 5-50 characters long
   - Should not contain numbers (except rare cases like "Van Duc II")
   - Should not contain special characters except Vietnamese accents
   - Should look like an actual person name

5. Return format:
   - Return exactly as found in the CV (preserve original capitalization)
   - Do NOT modify, translate, or reformat the name
   - If no clear candidate name found, return null
   - If multiple potential names, choose the most likely candidate name

GOOD EXAMPLES:
✅ "NGUYEN NGOC QUYNH ANH" (from "Họ tên: NGUYEN NGOC QUYNH ANH")
✅ "Le Van Duc" (from header section)
✅ "TRAN THI MINH HANG" (from beginning of CV)
✅ "Pham Minh Quan" (from contact information)

BAD EXAMPLES (DO NOT EXTRACT):
❌ "Hanoi University of Technology" (university name)
❌ "Senior Software Engineer" (job title)  
❌ "FPT Software Company" (company name)
❌ "Microsoft Office" (software name)
❌ "Ho Chi Minh City" (city name)

If the text is garbled, corrupted, or contains mostly numbers/symbols, return null.',

  example_input = 'NGUYEN NGOC QUYNH ANH
Email: quynhanh.op07@gmail.com
Phone: 04800200041
Address: Ho Chi Minh City
Position applying: Software Developer

WORK EXPERIENCE:
- Software Engineer at FPT Software (2020-2023)
- Developer at Viettel Group (2018-2020)

EDUCATION:
- Bachelor of Computer Science, Hanoi University of Technology',

  example_output = 'NGUYEN NGOC QUYNH ANH',
  
  updated_at = NOW()
WHERE field_name = 'full_name';

-- Also improve priority and validation rules
UPDATE ai_extraction_prompts 
SET 
  priority = 1,
  is_required = true,
  field_type = 'string',
  updated_at = NOW()
WHERE field_name = 'full_name';

-- Verify the update
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM ai_extraction_prompts 
    WHERE field_name = 'full_name' 
    AND prompt_template LIKE '%Vietnamese name characteristics%'
  ) THEN
    RAISE NOTICE 'Full name AI prompt successfully updated with Vietnamese-specific rules';
  ELSE
    RAISE WARNING 'Full name AI prompt update may have failed';
  END IF;
END $$;

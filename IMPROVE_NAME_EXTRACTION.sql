-- Improved AI prompts for name extraction
-- Chạy script này trong Supabase SQL Editor để cải thiện prompt extract tên

-- Update prompt cho full_name để extract tên tốt hơn
UPDATE ai_extraction_prompts 
SET 
  prompt_template = 'Extract full name of the candidate from CV text. 

RULES FOR NAME EXTRACTION:
1. Look for patterns like: "Họ tên:", "Tên:", "Full Name:", "Name:", or names at the beginning of CV
2. Vietnamese names typically have 2-4 words, all properly capitalized
3. Common Vietnamese name patterns: NGUYEN VAN A, LE THI B, TRAN MINH C
4. Look in these sections first: header, personal info, contact details
5. Avoid: company names, titles, course names, or obvious non-person names
6. If multiple names found, pick the one most likely to be the candidate''s name
7. Return exactly as found (keep original capitalization and spacing)
8. DO NOT guess or create names - only extract what is clearly visible

EXAMPLES:
✅ Good: "NGUYEN NGOC QUYNH ANH", "Le Van Duc", "TRAN THI MINH HANG"  
❌ Bad: "Hanoi University", "Software Engineer", "Microsoft", "CV Template"

If no clear candidate name is found, return null.',
  
  example_input = 'NGUYEN NGOC QUYNH ANH
Email: quynhanh.op07@gmail.com
Phone: 04800200041
Position applying: Software Developer
...rest of CV content...',

  example_output = 'NGUYEN NGOC QUYNH ANH',
  
  updated_at = NOW()
WHERE field_name = 'full_name';

-- Verify update
SELECT field_name, prompt_template, example_input, example_output 
FROM ai_extraction_prompts 
WHERE field_name = 'full_name';
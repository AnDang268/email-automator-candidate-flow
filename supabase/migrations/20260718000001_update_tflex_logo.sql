-- Migration: Update Tflexvn company logo and settings
-- Date: 2026-07-18

-- 1. Update company logo in company_info table for TFlex
UPDATE public.company_info 
SET company_logo_url = 'https://tflexvn.com/wp-content/uploads/2026/06/LOGO-TLFEX-03-scaled-e1780554936260-1024x327.png'
WHERE code = 'TFL' OR code = 'TFLEX' OR company_name LIKE '%T-FLEX%' OR company_name LIKE '%TFLEX%';

-- 2. Update system settings for tflex_logo_url
UPDATE public.system_settings
SET value = 'https://tflexvn.com/wp-content/uploads/2026/06/LOGO-TLFEX-03-scaled-e1780554936260-1024x327.png'
WHERE key = 'tflex_logo_url';

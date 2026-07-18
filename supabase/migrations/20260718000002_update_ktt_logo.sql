-- Migration: Update Kiên Thành Tín (KTT) company logo and settings
-- Date: 2026-07-18

-- 1. Update company logo in company_info table for KTT
UPDATE public.company_info 
SET company_logo_url = 'https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png'
WHERE code = 'KTT' OR company_name LIKE '%KIÊN THÀNH TÍN%';

-- 2. Update system settings for ktt_logo_url
UPDATE public.system_settings
SET value = 'https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png'
WHERE key = 'ktt_logo_url';

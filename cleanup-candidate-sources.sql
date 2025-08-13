-- Cleanup script for candidate sources
-- This script removes duplicate and obsolete candidate sources

-- 1. Deactivate ENHANCED_IMPORT (merged into AI_IMPORT)
UPDATE candidate_sources 
SET is_active = false 
WHERE code = 'ENHANCED_IMPORT';

-- 2. Update any candidates using ENHANCED_IMPORT to use AI_IMPORT
UPDATE candidates 
SET source = 'AI_IMPORT' 
WHERE source = 'ENHANCED_IMPORT';

-- 3. Update lowercase cv_upload to uppercase CV_UPLOAD
UPDATE candidates 
SET source = 'CV_UPLOAD' 
WHERE source = 'cv_upload';

-- 4. Update enhanced_import to AI_IMPORT
UPDATE candidates 
SET source = 'AI_IMPORT' 
WHERE source = 'enhanced_import';

-- 5. Check for any other non-standard source values
SELECT DISTINCT source, COUNT(*) as count
FROM candidates 
WHERE source NOT IN (
    'WEBSITE', 'LINKEDIN', 'FACEBOOK', 'JOB_PORTAL', 
    'REFERRAL', 'HEADHUNT', 'CV_UPLOAD', 'AI_IMPORT', 
    'WALK_IN', 'EVENT', 'OTHER'
)
GROUP BY source
ORDER BY count DESC;

-- 6. Update any non-standard sources to OTHER
UPDATE candidates 
SET source = 'OTHER' 
WHERE source NOT IN (
    'WEBSITE', 'LINKEDIN', 'FACEBOOK', 'JOB_PORTAL', 
    'REFERRAL', 'HEADHUNT', 'CV_UPLOAD', 'AI_IMPORT', 
    'WALK_IN', 'EVENT', 'OTHER'
) AND source IS NOT NULL;

-- 7. Final check - show current source distribution
SELECT 
    cs.code,
    cs.label,
    cs.is_active,
    COUNT(c.id) as candidate_count
FROM candidate_sources cs
LEFT JOIN candidates c ON c.source = cs.code
GROUP BY cs.code, cs.label, cs.is_active
ORDER BY cs.sort_order;
-- Cleanup script for candidate sources
-- This script removes duplicate and obsolete candidate sources

-- 1. Deactivate non-standard sources
UPDATE candidate_sources 
SET is_active = false 
WHERE code IN (
    'ENHANCED_IMPORT', 'google_drive', 'google_drive_ai', 'import', 
    'pdf_fallback', 'cv_upload', 'enhanced_import', 'ai_import',
    'RECRUITER', 'JOB_BOARD'
);

-- 2. Map candidates from obsolete sources to standard ones
-- ENHANCED_IMPORT -> AI_IMPORT
UPDATE candidates 
SET source = 'AI_IMPORT' 
WHERE source = 'ENHANCED_IMPORT';

-- google_drive, google_drive_ai -> AI_IMPORT
UPDATE candidates 
SET source = 'AI_IMPORT' 
WHERE source IN ('google_drive', 'google_drive_ai');

-- import, pdf_fallback -> CV_UPLOAD
UPDATE candidates 
SET source = 'CV_UPLOAD' 
WHERE source IN ('import', 'pdf_fallback');

-- lowercase variants to uppercase
UPDATE candidates 
SET source = 'CV_UPLOAD' 
WHERE source = 'cv_upload';

UPDATE candidates 
SET source = 'AI_IMPORT' 
WHERE source IN ('enhanced_import', 'ai_import');

-- RECRUITER -> HEADHUNT (similar function)
UPDATE candidates 
SET source = 'HEADHUNT' 
WHERE source = 'RECRUITER';

-- JOB_BOARD -> JOB_PORTAL (standardize naming)  
UPDATE candidates 
SET source = 'JOB_PORTAL' 
WHERE source = 'JOB_BOARD';

-- 3. Check for any remaining non-standard source values
SELECT DISTINCT source, COUNT(*) as count
FROM candidates 
WHERE source NOT IN (
    'WEBSITE', 'LINKEDIN', 'FACEBOOK', 'JOB_PORTAL', 
    'REFERRAL', 'HEADHUNT', 'CV_UPLOAD', 'AI_IMPORT', 
    'WALK_IN', 'EVENT', 'OTHER'
)
GROUP BY source
ORDER BY count DESC;

-- 4. Update any remaining non-standard sources to OTHER
UPDATE candidates 
SET source = 'OTHER' 
WHERE source NOT IN (
    'WEBSITE', 'LINKEDIN', 'FACEBOOK', 'JOB_PORTAL', 
    'REFERRAL', 'HEADHUNT', 'CV_UPLOAD', 'AI_IMPORT', 
    'WALK_IN', 'EVENT', 'OTHER'
) AND source IS NOT NULL;

-- 5. Delete obsolete source records (keep for reference but inactive)
-- Note: We keep them inactive instead of deleting for data integrity

-- 6. Final check - show current source distribution
SELECT 
    cs.code,
    cs.label,
    cs.is_active,
    cs.sort_order,
    COUNT(c.id) as candidate_count
FROM candidate_sources cs
LEFT JOIN candidates c ON c.source = cs.code
GROUP BY cs.code, cs.label, cs.is_active, cs.sort_order
ORDER BY cs.sort_order, cs.code;
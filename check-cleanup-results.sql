-- Check results after cleanup
-- 1. Show all candidate sources (active and inactive)
SELECT 
    code,
    label,
    is_active,
    sort_order,
    description
FROM candidate_sources
ORDER BY is_active DESC, sort_order, code;

-- 2. Show candidate count by source (only active sources)
SELECT 
    cs.code,
    cs.label,
    COUNT(c.id) as candidate_count
FROM candidate_sources cs
LEFT JOIN candidates c ON c.source = cs.code
WHERE cs.is_active = true
GROUP BY cs.code, cs.label, cs.sort_order
ORDER BY cs.sort_order;

-- 3. Check if any candidates still have non-standard sources
SELECT DISTINCT source, COUNT(*) as count
FROM candidates 
WHERE source NOT IN (
    'WEBSITE', 'LINKEDIN', 'FACEBOOK', 'JOB_PORTAL', 
    'REFERRAL', 'HEADHUNT', 'CV_UPLOAD', 'AI_IMPORT', 
    'WALK_IN', 'EVENT', 'OTHER'
)
GROUP BY source
ORDER BY count DESC;
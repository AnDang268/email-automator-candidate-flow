-- Check candidate sources table structure and data
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'candidate_sources'
ORDER BY ordinal_position;

-- Show current candidate sources
SELECT * FROM candidate_sources ORDER BY sort_order;

-- Check for any references to candidate sources in candidates table
SELECT DISTINCT source 
FROM candidates 
WHERE source IS NOT NULL 
ORDER BY source;
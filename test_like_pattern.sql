-- Test LIKE pattern matching bug in RPC

-- Test 1: Current RPC pattern (WRONG - too strict)
SELECT 
    'vote_show.admin.acts.view' LIKE 'vote_show.%.%' as matches_current_pattern,
    'vote_show.admin.view' LIKE 'vote_show.%.%' as matches_3_level;

-- Test 2: Count permissions that match current WRONG pattern
SELECT COUNT(*) as wrong_pattern_matches
FROM permissions
WHERE path LIKE 'vote_show.%.%'
  AND array_length(string_to_array(path, '.'), 1) >= 3;

-- Test 3: Count permissions that match CORRECT pattern (should use %)
SELECT COUNT(*) as correct_pattern_matches
FROM permissions
WHERE path LIKE 'vote_show%'
  AND array_length(string_to_array(path, '.'), 1) >= 3;

-- Test 4: Show the difference
SELECT 
    path,
    path LIKE 'vote_show.%.%' as wrong_pattern,
    path LIKE 'vote_show%' as correct_pattern,
    array_length(string_to_array(path, '.'), 1) as depth
FROM permissions
WHERE path LIKE 'vote_show%'
  AND array_length(string_to_array(path, '.'), 1) >= 3
LIMIT 10;

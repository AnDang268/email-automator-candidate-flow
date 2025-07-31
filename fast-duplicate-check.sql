-- FAST DUPLICATE CHECK - Replace your database query with this
-- Single query instead of multiple checks

WITH file_check AS (
  SELECT 
    $1 as input_file_id,
    CASE 
      WHEN EXISTS (SELECT 1 FROM documents WHERE file_id = $1) 
      THEN 'duplicate_file'
      ELSE 'new_file'
    END as file_status
)
SELECT 
  input_file_id as file_id,
  file_status,
  CASE 
    WHEN file_status = 'duplicate_file' THEN 'SKIP_PROCESSING'
    ELSE 'PROCEED_PROCESSING'
  END as action
FROM file_check; 
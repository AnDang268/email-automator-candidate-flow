-- Fix foreign key constraint to allow deleting parent groups
ALTER TABLE app_categories
DROP CONSTRAINT IF EXISTS app_categories_parent_id_fkey,
ADD CONSTRAINT app_categories_parent_id_fkey 
FOREIGN KEY (parent_id) 
REFERENCES app_categories(id) 
ON DELETE SET NULL;

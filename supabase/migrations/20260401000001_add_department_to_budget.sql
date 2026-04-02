-- Migration to add department_id to budget_items
-- Date: 2026-04-01

-- 1. Add department_id column
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'budget_items' AND column_name = 'department_id'
    ) THEN 
        ALTER TABLE public.budget_items ADD COLUMN department_id INTEGER REFERENCES public.departments(id);
    END IF;
END $$;

-- 2. Add index for performance
CREATE INDEX IF NOT EXISTS idx_budget_items_department_id ON public.budget_items(department_id);

-- 3. Update existing 2026 IT budget items to have department_id = (SELECT id FROM departments WHERE code = 'IT' LIMIT 1)
UPDATE public.budget_items 
SET department_id = (SELECT id FROM departments WHERE code = 'IT' LIMIT 1)
WHERE year = 2026 AND department_id IS NULL;

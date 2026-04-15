-- Add gap fields to printing_templates
ALTER TABLE public.printing_templates
ADD COLUMN IF NOT EXISTS horizontal_gap integer DEFAULT 2,
ADD COLUMN IF NOT EXISTS vertical_gap integer DEFAULT 3;

-- Update existing rows with defaults
UPDATE public.printing_templates
SET 
  horizontal_gap = COALESCE(horizontal_gap, 2),
  vertical_gap = COALESCE(vertical_gap, 3);

-- Update specifically the 50x50 template if it exists
UPDATE public.printing_templates
SET horizontal_gap = 2, vertical_gap = 3
WHERE name LIKE '%50x50%';

-- Add typography and layout control fields to printing_templates
ALTER TABLE public.printing_templates
ADD COLUMN IF NOT EXISTS font_size_scale numeric DEFAULT 1.0,
ADD COLUMN IF NOT EXISTS max_lines integer DEFAULT 2;

-- Set defaults for existing rows
UPDATE public.printing_templates
SET 
  font_size_scale = COALESCE(font_size_scale, 1.0),
  max_lines = COALESCE(max_lines, 2);

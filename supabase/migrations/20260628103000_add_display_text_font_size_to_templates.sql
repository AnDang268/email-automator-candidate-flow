-- Add display_text_font_size field to printing_templates
ALTER TABLE public.printing_templates
ADD COLUMN IF NOT EXISTS display_text_font_size integer DEFAULT 9;

-- Set default for existing rows
UPDATE public.printing_templates
SET display_text_font_size = COALESCE(display_text_font_size, 9)
WHERE id IS NOT NULL;

-- Add missing configuration fields to printing_templates
ALTER TABLE public.printing_templates
ADD COLUMN IF NOT EXISTS content_fields text[] DEFAULT ARRAY['sku', 'lot_no']::text[],
ADD COLUMN IF NOT EXISTS display_fields text[] DEFAULT ARRAY['product_name']::text[],
ADD COLUMN IF NOT EXISTS margin_top integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS margin_bottom integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS separator text DEFAULT '|';

-- Update existing rows with defaults to avoid null issues
UPDATE public.printing_templates
SET 
  content_fields = COALESCE(content_fields, ARRAY['sku', 'lot_no']),
  display_fields = COALESCE(display_fields, ARRAY['product_name']),
  margin_top = COALESCE(margin_top, 0),
  margin_bottom = COALESCE(margin_bottom, 0),
  separator = COALESCE(separator, '|');

-- Add alignment and sizing fields to printing_templates
ALTER TABLE public.printing_templates
ADD COLUMN IF NOT EXISTS qr_size integer DEFAULT 28,
ADD COLUMN IF NOT EXISTS vertical_align text DEFAULT 'center',
ADD COLUMN IF NOT EXISTS text_align text DEFAULT 'center';

-- Update existing rows with sensible defaults to prevent breaking current templates
UPDATE public.printing_templates
SET 
  qr_size = COALESCE(qr_size, 28),
  vertical_align = COALESCE(vertical_align, 'center'),
  text_align = COALESCE(text_align, 'center');

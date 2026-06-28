-- Add template info columns to printing_logs table
ALTER TABLE public.printing_logs
ADD COLUMN IF NOT EXISTS template_name TEXT,
ADD COLUMN IF NOT EXISTS label_width INTEGER,
ADD COLUMN IF NOT EXISTS label_height INTEGER;

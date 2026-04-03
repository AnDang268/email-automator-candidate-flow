-- Migration to add recall tracking to user_resources
ALTER TABLE public.user_resources ADD COLUMN IF NOT EXISTS recall_date DATE;
ALTER TABLE public.user_resources ADD COLUMN IF NOT EXISTS recall_reason TEXT;

-- Index for better reporting and filtering
CREATE INDEX IF NOT EXISTS idx_user_resources_recall_date ON public.user_resources(recall_date);

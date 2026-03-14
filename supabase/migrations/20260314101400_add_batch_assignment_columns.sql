-- Add batch assignment columns to user_resources and asset_handovers
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS batch_id TEXT,
  ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS it_name TEXT,
  ADD COLUMN IF NOT EXISTS sender_name TEXT,
  ADD COLUMN IF NOT EXISTS sender_dept TEXT;

ALTER TABLE public.asset_handovers
  ADD COLUMN IF NOT EXISTS batch_id TEXT;

-- Index for faster batch lookup
CREATE INDEX IF NOT EXISTS idx_user_resources_batch_id ON public.user_resources(batch_id);
CREATE INDEX IF NOT EXISTS idx_asset_handovers_batch_id ON public.asset_handovers(batch_id);

COMMENT ON COLUMN public.user_resources.batch_id IS 'Unique ID for the allocation session (Wizard Batch)';
COMMENT ON COLUMN public.asset_handovers.batch_id IS 'Link to the allocation batch ID';

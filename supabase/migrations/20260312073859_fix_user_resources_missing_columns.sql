-- ============================================================================
-- REMEDIATION: Fix user_resources schema
-- Fully idempotent — uses DO blocks to check column existence before altering.
-- Run this in Supabase Dashboard > SQL Editor
-- ============================================================================

-- 1. Drop NOT NULL from employee_id only IF it exists and is NOT NULL
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'user_resources'
      AND column_name = 'employee_id'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.user_resources ALTER COLUMN employee_id DROP NOT NULL;
  END IF;
END$$;

-- 2. Add user_id UUID column if missing
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 3. Add relational columns
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_network_device_id UUID;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_contract_id UUID;

-- 4. Add feature columns
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS access_url TEXT;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS password TEXT;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS handover_to_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 5. Widen access_level CHECK to accept both uppercase and lowercase
ALTER TABLE public.user_resources
  DROP CONSTRAINT IF EXISTS user_resources_access_level_check;

ALTER TABLE public.user_resources
  ADD CONSTRAINT user_resources_access_level_check
  CHECK (access_level IS NULL OR access_level IN (
    'read',  'write',  'admin',  'full',  'limited',
    'READ',  'WRITE',  'ADMIN',  'FULL',  'LIMITED'
  ));

-- 6. Widen resource_type CHECK to include VPN_ACCESS
ALTER TABLE public.user_resources
  DROP CONSTRAINT IF EXISTS user_resources_resource_type_check;

ALTER TABLE public.user_resources
  ADD CONSTRAINT user_resources_resource_type_check
  CHECK (resource_type IN (
    'EMAIL_ACCOUNT', 'SOFTWARE_LICENSE', 'CLOUD_SERVICE', 'HARDWARE_DEVICE',
    'SYSTEM_ACCESS', 'APPLICATION_ACCESS', 'DATABASE_ACCESS', 'NETWORK_ACCESS',
    'VPN_ACCESS', 'SIM_CARD', 'OTHER'
  ));

-- 7. Indexes
CREATE INDEX IF NOT EXISTS idx_user_resources_user_id ON public.user_resources(user_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_related_asset ON public.user_resources(related_asset_id);

COMMENT ON COLUMN public.user_resources.user_id IS 'UUID FK to profiles — primary identity for new rows';

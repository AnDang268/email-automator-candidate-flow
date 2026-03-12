-- ============================================================================
-- REMEDIATION: Fix user_resources schema for the refactored frontend code
-- Safe to run multiple times (uses IF NOT EXISTS / IF EXISTS).
-- ============================================================================

-- 1. Drop NOT NULL from legacy identity columns so new inserts (which use
--    user_id UUID instead of employee_id VARCHAR) don't get blocked.
ALTER TABLE public.user_resources
  ALTER COLUMN employee_id DROP NOT NULL;

ALTER TABLE public.user_resources
  ALTER COLUMN employee_name DROP NOT NULL;

ALTER TABLE public.user_resources
  ALTER COLUMN department DROP NOT NULL;

-- 2. Add user_id (UUID FK to profiles) if not yet present.
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 3. Add new relational columns.
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_network_device_id UUID;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_contract_id UUID;

-- 4. Add feature columns.
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS access_url TEXT;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS password TEXT;

ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS handover_to_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 5. Widen access_level CHECK to accept both uppercase and lowercase.
ALTER TABLE public.user_resources
  DROP CONSTRAINT IF EXISTS user_resources_access_level_check;

ALTER TABLE public.user_resources
  ADD CONSTRAINT user_resources_access_level_check
  CHECK (access_level IS NULL OR access_level IN (
    'read',  'write',  'admin',  'full',  'limited',
    'READ',  'WRITE',  'ADMIN',  'FULL',  'LIMITED'
  ));

-- 6. Widen resource_type CHECK to include VPN_ACCESS if missing.
ALTER TABLE public.user_resources
  DROP CONSTRAINT IF EXISTS user_resources_resource_type_check;

ALTER TABLE public.user_resources
  ADD CONSTRAINT user_resources_resource_type_check
  CHECK (resource_type IN (
    'EMAIL_ACCOUNT', 'SOFTWARE_LICENSE', 'CLOUD_SERVICE', 'HARDWARE_DEVICE',
    'SYSTEM_ACCESS', 'APPLICATION_ACCESS', 'DATABASE_ACCESS', 'NETWORK_ACCESS',
    'VPN_ACCESS', 'SIM_CARD', 'OTHER'
  ));

-- 7. Indexes.
CREATE INDEX IF NOT EXISTS idx_user_resources_user_id ON public.user_resources(user_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_related_asset ON public.user_resources(related_asset_id);

COMMENT ON COLUMN public.user_resources.user_id IS 'UUID FK to profiles (new identity column, replaces employee_id VARCHAR for new rows)';
COMMENT ON COLUMN public.user_resources.employee_id IS 'Legacy VARCHAR employee code - now nullable; kept for backward compatibility';

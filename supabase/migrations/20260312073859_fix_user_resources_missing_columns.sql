-- ============================================================================
-- REMEDIATION: Add missing columns to user_resources table
-- This migration safely adds all columns expected by the current frontend code
-- that may not exist if the remote DB only applied the original 20250930 schema.
-- All operations use IF NOT EXISTS / IF EXISTS to be idempotent.
-- ============================================================================

-- 1. Add user_id (UUID) - the refactored code uses this instead of employee_id VARCHAR
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 2. Add related_asset_id
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL;

-- 3. Add related_network_device_id
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_network_device_id UUID;

-- 4. Add related_contract_id
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS related_contract_id UUID;

-- 5. Add access_url
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS access_url TEXT;

-- 6. Add details JSONB for dynamic fields
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}'::jsonb;

-- 7. Add password (was dropped in patch, now re-added)
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS password TEXT;

-- 8. Add handover_to_user_id (UUID FK to profiles)
ALTER TABLE public.user_resources
  ADD COLUMN IF NOT EXISTS handover_to_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 9. Re-align access_level constraint to lowercase values used by new code
--    (old constraint: READ/WRITE/ADMIN/FULL/LIMITED uppercase)
--    (new code     : read/write/admin/full/limited lowercase)
ALTER TABLE public.user_resources DROP CONSTRAINT IF EXISTS user_resources_access_level_check;
ALTER TABLE public.user_resources
  ADD CONSTRAINT user_resources_access_level_check
  CHECK (access_level IN ('read', 'write', 'admin', 'full', 'limited',
                          'READ', 'WRITE', 'ADMIN', 'FULL', 'LIMITED'));

-- 10. Re-align resource_type constraint (add VPN_ACCESS if missing)
ALTER TABLE public.user_resources DROP CONSTRAINT IF EXISTS user_resources_resource_type_check;
ALTER TABLE public.user_resources
  ADD CONSTRAINT user_resources_resource_type_check
  CHECK (resource_type IN (
    'EMAIL_ACCOUNT',
    'SOFTWARE_LICENSE',
    'CLOUD_SERVICE',
    'HARDWARE_DEVICE',
    'SYSTEM_ACCESS',
    'APPLICATION_ACCESS',
    'DATABASE_ACCESS',
    'NETWORK_ACCESS',
    'VPN_ACCESS',
    'SIM_CARD',
    'OTHER'
  ));

-- 11. Make user_id index
CREATE INDEX IF NOT EXISTS idx_user_resources_user_id ON public.user_resources(user_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_related_asset ON public.user_resources(related_asset_id);

-- 12. Grant access
GRANT ALL ON public.user_resources TO authenticated;

COMMENT ON COLUMN public.user_resources.user_id IS 'UUID FK to profiles — the employee who owns this resource (replaces employee_id VARCHAR for new records)';
COMMENT ON COLUMN public.user_resources.details IS 'Dynamic resource-type-specific fields stored as JSONB';
COMMENT ON COLUMN public.user_resources.related_asset_id IS 'Optional FK to hardware asset this resource is tied to';

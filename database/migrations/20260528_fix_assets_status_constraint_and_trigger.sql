-- Migration: Fix assets status check constraint and add synchronization trigger
-- Purpose: Add 'ALLOCATED' status to assets status check constraint, sync out-of-sync allocations, and establish an automatic DB trigger to keep assets and user_resources in sync
-- Date: 2026-05-28

-- Step 1: Drop existing assets_status_check constraint
ALTER TABLE public.assets DROP CONSTRAINT IF EXISTS assets_status_check;

-- Step 2: Recreate assets_status_check constraint including 'ALLOCATED'
ALTER TABLE public.assets ADD CONSTRAINT assets_status_check 
CHECK (status::text = ANY (ARRAY[
  'ACTIVE'::character varying,
  'MAINTENANCE'::character varying,
  'RETIRED'::character varying,
  'LOST'::character varying,
  'DAMAGED'::character varying,
  'DISPOSED'::character varying,
  'TRANSFERRED'::character varying,
  'RESERVED'::character varying,
  'IN_STOCK'::character varying,
  'ALLOCATED'::character varying
]::text[]));

-- Step 3: Sync existing out-of-sync assets
-- For single-item hardware assets
UPDATE public.assets a
SET 
  employee_id = sub.employee_id,
  status = 'ALLOCATED',
  quantity_allocated = 1
FROM (
  SELECT DISTINCT ON (related_asset_id) related_asset_id, employee_id
  FROM public.user_resources
  WHERE status = 'ACTIVE'
  ORDER BY related_asset_id, updated_at DESC
) sub
WHERE a.id = sub.related_asset_id
  AND (a.category IS NULL OR UPPER(a.category) != 'SOFTWARE')
  AND a.quantity = 1;

-- For multi-item / software assets
UPDATE public.assets a
SET quantity_allocated = sub.alloc_count
FROM (
  SELECT related_asset_id, count(*) as alloc_count
  FROM public.user_resources
  WHERE status = 'ACTIVE'
  GROUP BY related_asset_id
) sub
WHERE a.id = sub.related_asset_id
  AND (a.category = 'SOFTWARE' OR a.quantity > 1);


-- Step 4: Create the trigger function for future sync
CREATE OR REPLACE FUNCTION public.sync_user_resources_to_assets()
RETURNS TRIGGER AS $$
DECLARE
  v_related_asset_id UUID;
  v_is_software BOOLEAN;
  v_quantity INTEGER;
  v_active_count INTEGER;
  v_employee_id UUID;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_user_resources_to_assets()
RETURNS TRIGGER AS $$
DECLARE
  v_related_asset_id UUID;
  v_is_software BOOLEAN;
  v_quantity INTEGER;
  v_active_count INTEGER;
  v_employee_id UUID;
BEGIN
  -- Determine which asset ID to sync
  IF TG_OP = 'DELETE' THEN
    v_related_asset_id := OLD.related_asset_id;
  ELSE
    v_related_asset_id := NEW.related_asset_id;
  END IF;

  -- If no related asset, do nothing
  IF v_related_asset_id IS NULL THEN
    RETURN NULL;
  END IF;

  -- Fetch asset details
  SELECT (UPPER(category) = 'SOFTWARE'), COALESCE(quantity, 1)
  INTO v_is_software, v_quantity
  FROM public.assets
  WHERE id = v_related_asset_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Count current active allocations for this asset
  SELECT COUNT(*)::INTEGER
  INTO v_active_count
  FROM public.user_resources
  WHERE related_asset_id = v_related_asset_id
    AND status = 'ACTIVE';

  -- Get the employee_id of the latest active allocation (if any)
  SELECT employee_id
  INTO v_employee_id
  FROM public.user_resources
  WHERE related_asset_id = v_related_asset_id
    AND status = 'ACTIVE'
  ORDER BY updated_at DESC
  LIMIT 1;

  -- Update the asset based on type and active count
  IF NOT v_is_software AND v_quantity = 1 THEN
    IF v_active_count > 0 THEN
      UPDATE public.assets
      SET 
        employee_id = v_employee_id,
        status = 'ALLOCATED',
        quantity_allocated = 1
      WHERE id = v_related_asset_id;
    ELSE
      UPDATE public.assets
      SET 
        employee_id = NULL,
        status = 'ACTIVE',
        quantity_allocated = 0
      WHERE id = v_related_asset_id;
    END IF;
  ELSE
    -- Software or bulk hardware
    UPDATE public.assets
    SET quantity_allocated = v_active_count
    WHERE id = v_related_asset_id;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Step 5: Create the trigger
DROP TRIGGER IF EXISTS trigger_sync_user_resources_to_assets ON public.user_resources;
CREATE TRIGGER trigger_sync_user_resources_to_assets
AFTER INSERT OR UPDATE OR DELETE ON public.user_resources
FOR EACH ROW
EXECUTE FUNCTION public.sync_user_resources_to_assets();

-- Force Supabase to refresh its schema cache
NOTIFY pgrst, 'reload schema';

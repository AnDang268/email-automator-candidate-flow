-- Migration: Add budget_item_id to contracts table and sync budget spent calculation
-- Date: 2026-08-24

-- 1. Add budget_item_id to contracts table if not exists
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'contracts' AND column_name = 'budget_item_id'
    ) THEN 
        ALTER TABLE public.contracts ADD COLUMN budget_item_id UUID REFERENCES public.budget_items(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Create index for faster querying
CREATE INDEX IF NOT EXISTS idx_contracts_budget_item_id ON public.contracts(budget_item_id);

-- 2. Update the central calculation function to include contracts table
CREATE OR REPLACE FUNCTION update_budget_spent()
RETURNS TRIGGER AS $$
DECLARE
    target_budget_item_id UUID;
BEGIN
    -- Determine target ID based on operation
    IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') THEN
        target_budget_item_id := NEW.budget_item_id;
    ELSIF (TG_OP = 'DELETE') THEN
        target_budget_item_id := OLD.budget_item_id;
    END IF;

    -- Update calculation for target ID
    IF target_budget_item_id IS NOT NULL THEN
        UPDATE public.budget_items
        SET actual_spent = (
            -- 1. Purchase Requests
            COALESCE((SELECT SUM(total_estimated_cost) FROM public.purchase_requests WHERE budget_item_id = target_budget_item_id AND status = 'PURCHASED'), 0)
            +
            -- 2. Maintenance Logs
            COALESCE((SELECT SUM(cost) FROM public.asset_maintenance_logs WHERE budget_item_id = target_budget_item_id AND status = 'COMPLETED'), 0)
            +
            -- 3. Hardware Assets (Direct adds)
            COALESCE((SELECT SUM(COALESCE(purchase_price, 0) * COALESCE(quantity, 1)) FROM public.assets WHERE budget_item_id = target_budget_item_id), 0)
            +
            -- 4. Software/User Resources (Direct adds)
            COALESCE((SELECT SUM(COALESCE(purchase_price, 0) * COALESCE(quantity, 1)) FROM public.user_resources WHERE budget_item_id = target_budget_item_id), 0)
            +
            -- 5. Contracts (Direct adds)
            COALESCE((SELECT SUM(COALESCE(contract_value, 0)) FROM public.contracts WHERE budget_item_id = target_budget_item_id AND status IN ('ACTIVE', 'COMPLETED')), 0)
        )
        WHERE id = target_budget_item_id;
    END IF;

    -- Handle ID changes during UPDATE
    IF (TG_OP = 'UPDATE' AND OLD.budget_item_id IS NOT NULL AND OLD.budget_item_id <> COALESCE(NEW.budget_item_id, '00000000-0000-0000-0000-000000000000'::uuid)) THEN
        UPDATE public.budget_items
        SET actual_spent = (
            COALESCE((SELECT SUM(total_estimated_cost) FROM public.purchase_requests WHERE budget_item_id = OLD.budget_item_id AND status = 'PURCHASED'), 0)
            +
            COALESCE((SELECT SUM(cost) FROM public.asset_maintenance_logs WHERE budget_item_id = OLD.budget_item_id AND status = 'COMPLETED'), 0)
            +
            COALESCE((SELECT SUM(COALESCE(purchase_price, 0) * COALESCE(quantity, 1)) FROM public.assets WHERE budget_item_id = OLD.budget_item_id), 0)
            +
            COALESCE((SELECT SUM(COALESCE(purchase_price, 0) * COALESCE(quantity, 1)) FROM public.user_resources WHERE budget_item_id = OLD.budget_item_id), 0)
            +
            COALESCE((SELECT SUM(COALESCE(contract_value, 0)) FROM public.contracts WHERE budget_item_id = OLD.budget_item_id AND status IN ('ACTIVE', 'COMPLETED')), 0)
        )
        WHERE id = OLD.budget_item_id;
    END IF;

    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

ALTER FUNCTION public.update_budget_spent() SET search_path = public, pg_temp;

-- 3. Apply triggers to all source tables
-- Contracts
DROP TRIGGER IF EXISTS tr_update_budget_spent_contracts ON public.contracts;
CREATE TRIGGER tr_update_budget_spent_contracts
AFTER INSERT OR UPDATE OR DELETE ON public.contracts
FOR EACH ROW EXECUTE FUNCTION update_budget_spent();

-- 4. Initial full sync to correct all values
UPDATE public.budget_items bi
SET actual_spent = (
    COALESCE((SELECT SUM(total_estimated_cost) FROM public.purchase_requests WHERE budget_item_id = bi.id AND status = 'PURCHASED'), 0)
    +
    COALESCE((SELECT SUM(cost) FROM public.asset_maintenance_logs WHERE budget_item_id = bi.id AND status = 'COMPLETED'), 0)
    +
    COALESCE((SELECT SUM(COALESCE(purchase_price, 0) * COALESCE(quantity, 1)) FROM public.assets WHERE budget_item_id = bi.id), 0)
    +
    COALESCE((SELECT SUM(COALESCE(purchase_price, 0) * COALESCE(quantity, 1)) FROM public.user_resources WHERE budget_item_id = bi.id), 0)
    +
    COALESCE((SELECT SUM(COALESCE(contract_value, 0)) FROM public.contracts WHERE budget_item_id = bi.id AND status IN ('ACTIVE', 'COMPLETED')), 0)
)
WHERE bi.id IS NOT NULL;

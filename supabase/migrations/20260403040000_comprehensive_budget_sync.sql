-- Migration: Comprehensive Budget Sync
-- Date: 2026-04-03

-- 1. Update the central calculation function to include all 4 tables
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
        )
        WHERE id = OLD.budget_item_id;
    END IF;

    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Apply triggers to all source tables
-- Purchase Requests
DROP TRIGGER IF EXISTS tr_update_budget_spent ON public.purchase_requests;
CREATE TRIGGER tr_update_budget_spent
AFTER INSERT OR UPDATE OR DELETE ON public.purchase_requests
FOR EACH ROW EXECUTE FUNCTION update_budget_spent();

-- Maintenance Logs
DROP TRIGGER IF EXISTS tr_update_budget_spent_maint ON public.asset_maintenance_logs;
CREATE TRIGGER tr_update_budget_spent_maint
AFTER INSERT OR UPDATE OR DELETE ON public.asset_maintenance_logs
FOR EACH ROW EXECUTE FUNCTION update_budget_spent();

-- Hardware Assets
DROP TRIGGER IF EXISTS tr_update_budget_spent_assets ON public.assets;
CREATE TRIGGER tr_update_budget_spent_assets
AFTER INSERT OR UPDATE OR DELETE ON public.assets
FOR EACH ROW EXECUTE FUNCTION update_budget_spent();

-- Software Resources
DROP TRIGGER IF EXISTS tr_update_budget_spent_resources ON public.user_resources;
CREATE TRIGGER tr_update_budget_spent_resources
AFTER INSERT OR UPDATE OR DELETE ON public.user_resources
FOR EACH ROW EXECUTE FUNCTION update_budget_spent();

-- 3. Initial full sync to correct all values
UPDATE public.budget_items bi
SET actual_spent = (
    COALESCE((SELECT SUM(total_estimated_cost) FROM public.purchase_requests WHERE budget_item_id = bi.id AND status = 'PURCHASED'), 0)
    +
    COALESCE((SELECT SUM(cost) FROM public.asset_maintenance_logs WHERE budget_item_id = bi.id AND status = 'COMPLETED'), 0)
    +
    COALESCE((SELECT SUM(COALESCE(purchase_price, 0) * COALESCE(quantity, 1)) FROM public.assets WHERE budget_item_id = bi.id), 0)
    +
    COALESCE((SELECT SUM(COALESCE(purchase_price, 0) * COALESCE(quantity, 1)) FROM public.user_resources WHERE budget_item_id = bi.id), 0)
);

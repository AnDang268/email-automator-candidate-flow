-- Migration: Enhance Budget Categories and Maintenance Integration
-- Date: 2026-04-03

-- 1. Add parent_category to budget_items
ALTER TABLE public.budget_items ADD COLUMN IF NOT EXISTS parent_category TEXT;

-- 2. Backfill parent_category based on current categories
-- Logic: 'Đầu tư' -> 'CAPEX', others -> 'OPEX'
UPDATE public.budget_items 
SET parent_category = 'CAPEX'
WHERE category = 'Đầu tư' AND parent_category IS NULL;

UPDATE public.budget_items 
SET parent_category = 'OPEX'
WHERE category IN ('Định phí', 'Biến phí', 'Đào tạo', 'Vendor') AND parent_category IS NULL;

-- 3. Refactor update_budget_spent() to include maintenance costs
CREATE OR REPLACE FUNCTION update_budget_spent()
RETURNS TRIGGER AS $$
DECLARE
    target_budget_item_id UUID;
BEGIN
    -- Determine which budget item needs updating
    IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') THEN
        target_budget_item_id := NEW.budget_item_id;
    ELSIF (TG_OP = 'DELETE') THEN
        target_budget_item_id := OLD.budget_item_id;
    END IF;

    IF target_budget_item_id IS NOT NULL THEN
        UPDATE public.budget_items
        SET actual_spent = (
            (SELECT COALESCE(SUM(total_estimated_cost), 0) FROM public.purchase_requests WHERE budget_item_id = target_budget_item_id AND status = 'PURCHASED')
            +
            (SELECT COALESCE(SUM(cost), 0) FROM public.asset_maintenance_logs WHERE budget_item_id = target_budget_item_id AND status = 'COMPLETED')
        )
        WHERE id = target_budget_item_id;
    END IF;

    -- If it's an update and the budget_item_id changed, we also need to update the OLD one
    IF (TG_OP = 'UPDATE' AND OLD.budget_item_id IS NOT NULL AND OLD.budget_item_id <> COALESCE(NEW.budget_item_id, '00000000-0000-0000-0000-000000000000'::uuid)) THEN
        UPDATE public.budget_items
        SET actual_spent = (
            (SELECT COALESCE(SUM(total_estimated_cost), 0) FROM public.purchase_requests WHERE budget_item_id = OLD.budget_item_id AND status = 'PURCHASED')
            +
            (SELECT COALESCE(SUM(cost), 0) FROM public.asset_maintenance_logs WHERE budget_item_id = OLD.budget_item_id AND status = 'COMPLETED')
        )
        WHERE id = OLD.budget_item_id;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Add trigger for asset_maintenance_logs
DROP TRIGGER IF EXISTS tr_update_budget_spent_maint ON public.asset_maintenance_logs;
CREATE TRIGGER tr_update_budget_spent_maint
AFTER INSERT OR UPDATE OR DELETE ON public.asset_maintenance_logs
FOR EACH ROW
EXECUTE FUNCTION update_budget_spent();

-- 5. Force update all budget items to sync actual_spent
UPDATE public.budget_items bi
SET actual_spent = (
    (SELECT COALESCE(SUM(total_estimated_cost), 0) FROM public.purchase_requests WHERE budget_item_id = bi.id AND status = 'PURCHASED')
    +
    (SELECT COALESCE(SUM(cost), 0) FROM public.asset_maintenance_logs WHERE budget_item_id = bi.id AND status = 'COMPLETED')
);

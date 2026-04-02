-- Migration to link Assets and User Resources to IT Budget
-- Date: 2026-04-01

-- 1. Add budget_item_id to assets table
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'assets' AND column_name = 'budget_item_id'
    ) THEN 
        ALTER TABLE public.assets ADD COLUMN budget_item_id UUID REFERENCES public.budget_items(id);
    END IF;
END $$;

-- 2. Add budget_item_id to user_resources table
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_resources' AND column_name = 'budget_item_id'
    ) THEN 
        ALTER TABLE public.user_resources ADD COLUMN budget_item_id UUID REFERENCES public.budget_items(id);
    END IF;
END $$;

-- 3. Update the budget spent calculation function
CREATE OR REPLACE FUNCTION update_budget_spent()
RETURNS TRIGGER AS $$
DECLARE
    target_budget_item_id UUID;
BEGIN
    -- Determine the budget item to update
    IF TG_OP = 'DELETE' THEN
        target_budget_item_id := OLD.budget_item_id;
    ELSE
        target_budget_item_id := NEW.budget_item_id;
    END IF;

    -- If budget_item_id changed, we need to update both old and new (handled by separate calls usually, but let's be robust)
    -- However, triggers firing per row will handle it if we just update the target_budget_item_id.
    -- To be safe, if it's an UPDATE and budget_item_id changed, the old one also needs refreshing.
    
    IF TG_OP = 'UPDATE' AND OLD.budget_item_id IS DISTINCT FROM NEW.budget_item_id AND OLD.budget_item_id IS NOT NULL THEN
        -- Refresh the OLD budget item
        UPDATE public.budget_items
        SET actual_spent = (
            (SELECT COALESCE(SUM(total_estimated_cost), 0) FROM public.purchase_requests WHERE budget_item_id = OLD.budget_item_id AND status = 'PURCHASED') +
            (SELECT COALESCE(SUM(purchase_price * quantity), 0) FROM public.assets WHERE budget_item_id = OLD.budget_item_id) +
            (SELECT COALESCE(SUM(purchase_price * COALESCE(quantity, 1)), 0) FROM public.user_resources WHERE budget_item_id = OLD.budget_item_id)
        ),
        updated_at = now()
        WHERE id = OLD.budget_item_id;
    END IF;

    IF target_budget_item_id IS NOT NULL THEN
        -- Refresh the NEW/CURRENT budget item
        UPDATE public.budget_items
        SET actual_spent = (
            (SELECT COALESCE(SUM(total_estimated_cost), 0) FROM public.purchase_requests WHERE budget_item_id = target_budget_item_id AND status = 'PURCHASED') +
            (SELECT COALESCE(SUM(purchase_price * quantity), 0) FROM public.assets WHERE budget_item_id = target_budget_item_id) +
            (SELECT COALESCE(SUM(purchase_price * COALESCE(quantity, 1)), 0) FROM public.user_resources WHERE budget_item_id = target_budget_item_id)
        ),
        updated_at = now()
        WHERE id = target_budget_item_id;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Add triggers to assets and user_resources
DROP TRIGGER IF EXISTS tr_update_budget_spent_assets ON public.assets;
CREATE TRIGGER tr_update_budget_spent_assets
AFTER INSERT OR UPDATE OR DELETE ON public.assets
FOR EACH ROW
EXECUTE FUNCTION update_budget_spent();

DROP TRIGGER IF EXISTS tr_update_budget_spent_resources ON public.user_resources;
CREATE TRIGGER tr_update_budget_spent_resources
AFTER INSERT OR UPDATE OR DELETE ON public.user_resources
FOR EACH ROW
EXECUTE FUNCTION update_budget_spent();

-- Also ensure purchase_requests trigger is using the updated function
DROP TRIGGER IF EXISTS tr_update_budget_spent ON public.purchase_requests;
CREATE TRIGGER tr_update_budget_spent
AFTER INSERT OR UPDATE OR DELETE ON public.purchase_requests
FOR EACH ROW
EXECUTE FUNCTION update_budget_spent();

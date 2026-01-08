
-- Improving the trigger function robustness and Adding Cost Columns

-- 1. Add missing cost columns if they don't exist
ALTER TABLE "public"."user_resources"
ADD COLUMN IF NOT EXISTS "monthly_cost" NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS "cost_center" TEXT;

-- 2. Make the trigger function robust against errors
CREATE OR REPLACE FUNCTION update_asset_allocation_count()
RETURNS TRIGGER AS $$
BEGIN
    -- Wrap in exception block to prevent transaction failure on minor errors
    BEGIN
        -- Handle INSERT
        IF (TG_OP = 'INSERT') THEN
            IF NEW.related_asset_id IS NOT NULL AND NEW.status = 'ACTIVE' THEN
                UPDATE "public"."assets"
                SET quantity_allocated = quantity_allocated + COALESCE(NEW.quantity, 1)
                WHERE id = NEW.related_asset_id;
            END IF;
        
        -- Handle DELETE
        ELSIF (TG_OP = 'DELETE') THEN
            IF OLD.related_asset_id IS NOT NULL AND OLD.status = 'ACTIVE' THEN
                UPDATE "public"."assets"
                SET quantity_allocated = GREATEST(0, quantity_allocated - COALESCE(OLD.quantity, 1))
                WHERE id = OLD.related_asset_id;
            END IF;

        -- Handle UPDATE
        ELSIF (TG_OP = 'UPDATE') THEN
             -- Check if relevant fields changed to avoid unnecessary updates
            IF (OLD.related_asset_id IS DISTINCT FROM NEW.related_asset_id) OR
               (OLD.status IS DISTINCT FROM NEW.status) OR
               (OLD.quantity IS DISTINCT FROM NEW.quantity) THEN
               
                -- Revert OLD effect
                IF OLD.related_asset_id IS NOT NULL AND OLD.status = 'ACTIVE' THEN
                    UPDATE "public"."assets"
                    SET quantity_allocated = GREATEST(0, quantity_allocated - COALESCE(OLD.quantity, 1))
                    WHERE id = OLD.related_asset_id;
                END IF;

                -- Apply NEW effect
                IF NEW.related_asset_id IS NOT NULL AND NEW.status = 'ACTIVE' THEN
                    UPDATE "public"."assets"
                    SET quantity_allocated = quantity_allocated + COALESCE(NEW.quantity, 1)
                    WHERE id = NEW.related_asset_id;
                END IF;
            END IF;
        END IF;
    EXCEPTION WHEN OTHERS THEN
        -- Log output but don't fail the transaction
        RAISE NOTICE 'Error in update_asset_allocation_count trigger: %', SQLERRM;
    END;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- 3. Notify PostgREST to reload schema
NOTIFY pgrst, 'reload config';

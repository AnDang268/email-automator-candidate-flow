-- Add Quantity columns to Assets table
ALTER TABLE "public"."assets"
ADD COLUMN IF NOT EXISTS "quantity" INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS "quantity_allocated" INTEGER DEFAULT 0;

-- Add Quantity column to User Resources table (Allocation quantity)
ALTER TABLE "public"."user_resources"
ADD COLUMN IF NOT EXISTS "quantity" INTEGER DEFAULT 1;

-- Function to handle allocation updates (Weighted by quantity)
CREATE OR REPLACE FUNCTION update_asset_allocation_count()
RETURNS TRIGGER AS $$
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
         -- If quantity changed or status changed or asset changed
         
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
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create Trigger (Recreate to ensure latest version)
DROP TRIGGER IF EXISTS trigger_asset_allocation_count ON "public"."user_resources";
CREATE TRIGGER trigger_asset_allocation_count
AFTER INSERT OR UPDATE OR DELETE ON "public"."user_resources"
FOR EACH ROW EXECUTE FUNCTION update_asset_allocation_count();

-- Initial Recalculation (Fix existing data)
WITH calculated_counts AS (
    SELECT related_asset_id, SUM(COALESCE(quantity, 1)) as total_qty
    FROM user_resources
    WHERE related_asset_id IS NOT NULL AND status = 'ACTIVE'
    GROUP BY related_asset_id
)
UPDATE assets
SET quantity_allocated = calculated_counts.total_qty
FROM calculated_counts
WHERE assets.id = calculated_counts.related_asset_id;

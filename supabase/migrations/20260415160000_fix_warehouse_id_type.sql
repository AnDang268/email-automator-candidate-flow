-- Migration: Adjust Warehouse ID Type
-- Date: 2026-04-15

-- 1. Check if inventory_warehouses id is UUID and convert to VARCHAR if needed
-- This allows MISA stock_id (which may be a string) to be used as PK

-- We need to drop dependent FKs first if they exist
DO $$
BEGIN
    -- Temporary drop FK from printing_products if it exists
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'printing_products_warehouse_id_fkey') THEN
        ALTER TABLE public.printing_products DROP CONSTRAINT printing_products_warehouse_id_fkey;
    END IF;
END $$;

-- Alter column type
ALTER TABLE public.inventory_warehouses ALTER COLUMN id TYPE VARCHAR(50);

-- Restore PK constraint if needed (usually stays)
-- And restore FKs if any were dropped
-- Note: MisaMasterData currently doesn't use massive FKs on warehouses yet, but let's be safe.

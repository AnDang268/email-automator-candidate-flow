
-- Add Foreign Key constraint if it doesn't exist
DO $$ 
BEGIN 
    -- First, ensure inventory_warehouses.code is UNIQUE so it can be referenced
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'inventory_warehouses_code_key'
    ) THEN 
        ALTER TABLE "inventory_warehouses" ADD CONSTRAINT "inventory_warehouses_code_key" UNIQUE ("code");
    END IF;

    -- Then add the FK
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_inventory_tickets_warehouse'
    ) THEN 
        ALTER TABLE "inventory_tickets" 
        ADD CONSTRAINT "fk_inventory_tickets_warehouse" 
        FOREIGN KEY ("warehouse") 
        REFERENCES "inventory_warehouses" ("code")
        ON UPDATE CASCADE; -- Good practice for natural keys
    END IF;
END $$;

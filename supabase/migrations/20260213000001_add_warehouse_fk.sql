
-- Add Foreign Key constraint if it doesn't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_inventory_tickets_warehouse'
    ) THEN 
        ALTER TABLE "inventory_tickets" 
        ADD CONSTRAINT "fk_inventory_tickets_warehouse" 
        FOREIGN KEY ("warehouse") 
        REFERENCES "inventory_warehouses" ("id");
    END IF;
END $$;

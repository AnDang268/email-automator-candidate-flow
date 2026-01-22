
-- Add scanned_by column to inventory_ticket_items if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'inventory_ticket_items' 
        AND column_name = 'scanned_by'
    ) THEN
        ALTER TABLE "inventory_ticket_items" 
        ADD COLUMN "scanned_by" uuid REFERENCES "auth"."users"("id");
    END IF;
END $$;

-- Force schema cache reload (Supabase usually handles this on DDL, but good to be sure if possible using notify)
NOTIFY pgrst, 'reload schema';

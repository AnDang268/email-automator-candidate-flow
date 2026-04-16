-- Add type column to dim_customers
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dim_customers' AND column_name = 'type') THEN
        ALTER TABLE public.dim_customers ADD COLUMN type TEXT DEFAULT 'customer';
        COMMENT ON COLUMN public.dim_customers.type IS 'customer, vendor, or both';
    END IF;
END $$;

-- Update existing records if we can infer them, otherwise leave as customer
-- (Most existing records in dim_customers are likely customers)

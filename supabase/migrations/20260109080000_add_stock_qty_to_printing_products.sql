-- Add stock_qty column to printing_products table
ALTER TABLE "public"."printing_products"
ADD COLUMN "stock_qty" integer DEFAULT 0;

-- Update RLS if necessary (existing policies cover 'all columns' usually, but good to check)
-- The existing Policy "Enable read access for all users" using (true) will cover this.

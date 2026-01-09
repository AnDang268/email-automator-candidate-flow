-- Add warehouse column to printing_products table
ALTER TABLE printing_products ADD COLUMN IF NOT EXISTS warehouse text;

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS idx_printing_products_warehouse ON printing_products(warehouse);

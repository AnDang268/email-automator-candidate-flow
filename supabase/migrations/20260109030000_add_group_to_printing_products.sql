-- Add product_group column to printing_products table
ALTER TABLE printing_products 
ADD COLUMN IF NOT EXISTS product_group TEXT;

-- Comment for clarity
COMMENT ON COLUMN printing_products.product_group IS 'Nhóm sản phẩm for categorization and filtering';

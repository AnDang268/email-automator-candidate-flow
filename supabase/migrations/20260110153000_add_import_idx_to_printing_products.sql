-- Add import_idx column to preserve Excel row order
ALTER TABLE public.printing_products 
ADD COLUMN import_idx bigint;

COMMENT ON COLUMN public.printing_products.import_idx IS 'Index to preserve import order from Excel file';

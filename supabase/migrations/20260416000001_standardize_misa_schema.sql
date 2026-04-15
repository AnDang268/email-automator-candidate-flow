-- Migration: Standardize MISA Master Data Schema
-- Date: 2026-04-16
-- Description: Ensure master data tables have proper indexes, constraints, and standardized types for MISA synchronization.

-- 1. Dim Product Groups
CREATE INDEX IF NOT EXISTS idx_dim_product_groups_misa_code ON public.dim_product_groups(misa_code);
CREATE INDEX IF NOT EXISTS idx_dim_product_groups_parent_id ON public.dim_product_groups(parent_id);

-- 2. Dim Products
-- Ensure tax_rate is numeric if possible (MISA often returns it as percentage)
-- But for now, let's keep it as is if it has data, just add indexes.
CREATE INDEX IF NOT EXISTS idx_dim_products_sku_code ON public.dim_products(sku_code);
CREATE INDEX IF NOT EXISTS idx_dim_products_group_id ON public.dim_products(group_id);
CREATE INDEX IF NOT EXISTS idx_dim_products_inactive ON public.dim_products(inactive);

-- Fix FK with ON DELETE SET NULL to allow group deletion without breaking products
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'dim_products_group_id_fkey') THEN
        ALTER TABLE public.dim_products DROP CONSTRAINT dim_products_group_id_fkey;
    END IF;
    
    ALTER TABLE public.dim_products 
    ADD CONSTRAINT dim_products_group_id_fkey 
    FOREIGN KEY (group_id) 
    REFERENCES public.dim_product_groups(group_id) 
    ON DELETE SET NULL;
END $$;

-- 3. Dim Customer Groups
CREATE INDEX IF NOT EXISTS idx_dim_customer_groups_misa_code ON public.dim_customer_groups(misa_code);

-- 4. Dim Customers
CREATE INDEX IF NOT EXISTS idx_dim_customers_misa_code ON public.dim_customers(misa_code);
CREATE INDEX IF NOT EXISTS idx_dim_customers_group_id ON public.dim_customers(group_id);
CREATE INDEX IF NOT EXISTS idx_dim_customers_inactive ON public.dim_customers(inactive);

-- Fix FK for Customers
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'dim_customers_group_id_fkey') THEN
        ALTER TABLE public.dim_customers DROP CONSTRAINT dim_customers_group_id_fkey;
    END IF;
    
    ALTER TABLE public.dim_customers 
    ADD CONSTRAINT dim_customers_group_id_fkey 
    FOREIGN KEY (group_id) 
    REFERENCES public.dim_customer_groups(group_id) 
    ON DELETE SET NULL;
END $$;

-- 5. Inventory Warehouses (Wait, check if it has is_active or inactive)
-- In migration 20260212000011 it had is_active BOOLEAN DEFAULT true (implied)
-- Let's ensure it has standard columns.
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inventory_warehouses' AND column_name = 'updated_at') THEN
        ALTER TABLE public.inventory_warehouses ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;
END $$;

-- Update trigger for warehouses if missing
DROP TRIGGER IF EXISTS tr_inventory_warehouses_updated_at ON public.inventory_warehouses;
CREATE TRIGGER tr_inventory_warehouses_updated_at BEFORE UPDATE ON public.inventory_warehouses FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

-- 6. Dim Units
CREATE INDEX IF NOT EXISTS idx_dim_units_inactive ON public.dim_units(inactive);

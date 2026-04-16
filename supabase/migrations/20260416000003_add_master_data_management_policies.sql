-- Migration: Add Management Policies for MISA Master Data
-- Date: 2026-04-16
-- Purpose: Enable CRUD operations for authenticated users on MISA master data tables

-- 1. inventory_warehouses
DO $$ 
BEGIN
    -- Drop existing insert/update/delete if any to avoid duplicates
    DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.inventory_warehouses;
    
    CREATE POLICY "Enable all access for authenticated users" ON public.inventory_warehouses
        FOR ALL TO authenticated
        USING (true)
        WITH CHECK (true);
END $$;

-- 2. dim_customers
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_customers;
    CREATE POLICY "Enable all access for authenticated users" ON public.dim_customers
        FOR ALL TO authenticated
        USING (true)
        WITH CHECK (true);
END $$;

-- 3. dim_products
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_products;
    CREATE POLICY "Enable all access for authenticated users" ON public.dim_products
        FOR ALL TO authenticated
        USING (true)
        WITH CHECK (true);
END $$;

-- 4. dim_product_groups
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_product_groups;
    CREATE POLICY "Enable all access for authenticated users" ON public.dim_product_groups
        FOR ALL TO authenticated
        USING (true)
        WITH CHECK (true);
END $$;

-- 5. dim_customer_groups
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_customer_groups;
    CREATE POLICY "Enable all access for authenticated users" ON public.dim_customer_groups
        FOR ALL TO authenticated
        USING (true)
        WITH CHECK (true);
END $$;

-- 6. dim_units
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_units;
    CREATE POLICY "Enable all access for authenticated users" ON public.dim_units
        FOR ALL TO authenticated
        USING (true)
        WITH CHECK (true);
END $$;

-- Ensure RLS is enabled on all tables
ALTER TABLE public.inventory_warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_product_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_customer_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_units ENABLE ROW LEVEL SECURITY;

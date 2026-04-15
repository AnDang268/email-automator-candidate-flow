-- Migration: Fix Master Data Sync - Add Missing Columns and Triggers
-- Date: 2026-04-15

-- 1. Add updated_at column to tables if missing
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dim_customers' AND column_name = 'updated_at') THEN
        ALTER TABLE public.dim_customers ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dim_products' AND column_name = 'updated_at') THEN
        ALTER TABLE public.dim_products ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dim_product_groups' AND column_name = 'updated_at') THEN
        ALTER TABLE public.dim_product_groups ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dim_units' AND column_name = 'updated_at') THEN
        ALTER TABLE public.dim_units ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dim_customer_groups' AND column_name = 'updated_at') THEN
        ALTER TABLE public.dim_customer_groups ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;
END $$;

-- 2. Add misa_code to dim_customer_groups if missing
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dim_customer_groups' AND column_name = 'misa_code') THEN
        ALTER TABLE public.dim_customer_groups ADD COLUMN misa_code VARCHAR(100);
    END IF;
END $$;

-- 3. Create or replace the trigger function for updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 4. Apply triggers to master data tables
DROP TRIGGER IF EXISTS tr_dim_customers_updated_at ON public.dim_customers;
CREATE TRIGGER tr_dim_customers_updated_at BEFORE UPDATE ON public.dim_customers FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_dim_products_updated_at ON public.dim_products;
CREATE TRIGGER tr_dim_products_updated_at BEFORE UPDATE ON public.dim_products FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_dim_product_groups_updated_at ON public.dim_product_groups;
CREATE TRIGGER tr_dim_product_groups_updated_at BEFORE UPDATE ON public.dim_product_groups FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_dim_units_updated_at ON public.dim_units;
CREATE TRIGGER tr_dim_units_updated_at BEFORE UPDATE ON public.dim_units FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_dim_customer_groups_updated_at ON public.dim_customer_groups;
CREATE TRIGGER tr_dim_customer_groups_updated_at BEFORE UPDATE ON public.dim_customer_groups FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_inventory_warehouses_updated_at ON public.inventory_warehouses;
CREATE TRIGGER tr_inventory_warehouses_updated_at BEFORE UPDATE ON public.inventory_warehouses FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

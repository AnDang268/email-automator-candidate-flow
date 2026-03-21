-- =========================================================================================
-- MIGRATION: 20260321_create_sales_order_schema.sql
-- DESCRIPTION: Creates tables for Sales Order functionality and Master Data Sync.
-- =========================================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Dim_Customer_Groups (Nhóm Khách hàng)
CREATE TABLE IF NOT EXISTS public.dim_customer_groups (
    group_id VARCHAR(50) PRIMARY KEY,
    group_name VARCHAR(255) NOT NULL,
    parent_id VARCHAR(50) REFERENCES public.dim_customer_groups(group_id),
    description VARCHAR(255),
    inactive BOOLEAN DEFAULT FALSE
);

-- 2. Dim_Customers (Khách hàng)
CREATE TABLE IF NOT EXISTS public.dim_customers (
    customer_id VARCHAR(50) PRIMARY KEY,
    misa_code VARCHAR(100),
    customer_name VARCHAR(500) NOT NULL,
    tax_code VARCHAR(50),
    debt_limit DECIMAL(18,2),
    payment_term VARCHAR(100),
    address VARCHAR(500),
    phone VARCHAR(100),
    email VARCHAR(255),
    group_id VARCHAR(50) REFERENCES public.dim_customer_groups(group_id),
    is_customer BOOLEAN DEFAULT TRUE,
    is_vendor BOOLEAN DEFAULT FALSE,
    inactive BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Dim_Product_Groups (Nhóm hàng hóa)
CREATE TABLE IF NOT EXISTS public.dim_product_groups (
    group_id VARCHAR(50) PRIMARY KEY,
    group_name VARCHAR(255) NOT NULL,
    parent_id VARCHAR(50) REFERENCES public.dim_product_groups(group_id),
    misa_code VARCHAR(50),
    inactive BOOLEAN DEFAULT FALSE
);

-- 4. Dim_Units (Đơn vị tính)
CREATE TABLE IF NOT EXISTS public.dim_units (
    unit_id VARCHAR(50) PRIMARY KEY,
    unit_name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    inactive BOOLEAN DEFAULT FALSE
);

-- 5. Dim_Products (Hàng hóa)
CREATE TABLE IF NOT EXISTS public.dim_products (
    sku_id VARCHAR(50) PRIMARY KEY,
    sku_code VARCHAR(100),
    product_name VARCHAR(255) NOT NULL,
    group_id VARCHAR(50) REFERENCES public.dim_product_groups(group_id),
    base_unit_id VARCHAR(50) REFERENCES public.dim_units(unit_id),
    item_type INT,
    category VARCHAR(100),
    unit VARCHAR(50),
    moq DECIMAL(18,2),
    pack_size DECIMAL(18,2),
    abc_class CHAR(1),
    unit_price DECIMAL(18,2),
    tax_rate VARCHAR(20),
    inactive BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Dim_Warehouses (Kho vật tư/Hàng hóa)
CREATE TABLE IF NOT EXISTS public.dim_warehouses (
    warehouse_id VARCHAR(50) PRIMARY KEY,
    warehouse_code VARCHAR(50) NOT NULL,
    warehouse_name VARCHAR(255) NOT NULL,
    description VARCHAR(255),
    inactive BOOLEAN DEFAULT FALSE
);

-- 7. Sale_Orders (Master: Thông tin chung đơn hàng)
CREATE TABLE IF NOT EXISTS public.sale_orders (
    order_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_code VARCHAR(50) UNIQUE NOT NULL,
    customer_id VARCHAR(50) REFERENCES public.dim_customers(customer_id),
    order_date DATE NOT NULL,
    delivery_date DATE,
    due_date DATE,
    salesperson_id VARCHAR(50),
    status VARCHAR(20) DEFAULT 'DRAFT',
    total_amount DECIMAL(18,2),
    total_discount DECIMAL(18,2),
    total_tax DECIMAL(18,2),
    final_amount DECIMAL(18,2),
    notes TEXT,
    created_by VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Sale_Order_Details (Detail: Chi tiết hàng hóa)
CREATE TABLE IF NOT EXISTS public.sale_order_details (
    detail_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.sale_orders(order_id) ON DELETE CASCADE,
    sku_id VARCHAR(50) REFERENCES public.dim_products(sku_id),
    warehouse VARCHAR(100),
    is_promotional BOOLEAN DEFAULT FALSE,
    unit_id VARCHAR(50) REFERENCES public.dim_units(unit_id),
    quantity DECIMAL(18,4) NOT NULL,
    unit_price DECIMAL(18,2) NOT NULL,
    product_status VARCHAR(100),
    discount_rate DECIMAL(5,2),
    discount_amount DECIMAL(18,2),
    price_after_discount DECIMAL(18,2),
    amount_after_discount DECIMAL(18,2),
    tax_rate VARCHAR(20),
    tax_amount DECIMAL(18,2),
    total_amount DECIMAL(18,2),
    lot_number VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add Row Level Security (RLS) policies
ALTER TABLE public.dim_customer_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_product_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_order_details ENABLE ROW LEVEL SECURITY;

-- Allow read access to all authenticated users for Master Data
CREATE POLICY "Enable read access for all users" ON public.dim_customer_groups FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON public.dim_customers FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON public.dim_product_groups FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON public.dim_units FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON public.dim_products FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON public.dim_warehouses FOR SELECT USING (true);

-- Allow full access to Sale Orders for authenticated users
CREATE POLICY "Enable full access for all users" ON public.sale_orders FOR ALL USING (true);
CREATE POLICY "Enable full access for all users" ON public.sale_order_details FOR ALL USING (true);

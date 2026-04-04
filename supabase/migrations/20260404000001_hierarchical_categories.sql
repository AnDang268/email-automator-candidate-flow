-- Migration: Hierarchical Categories for Budget and App-wide
-- Date: 2026-04-04

-- 1. Add parent_id to app_categories
ALTER TABLE public.app_categories ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.app_categories(id);

-- 2. Seed initial budget groups (Nhóm cha)
-- First, ensure BUDGET types exist
INSERT INTO public.app_categories (code, name, type, icon, sort_order) VALUES
('CAPEX', 'CAPEX (Đầu tư)', 'BUDGET_GROUP', '🏗️', 10),
('OPEX', 'OPEX (Vận hành)', 'BUDGET_GROUP', '⚙️', 20),
('PROJECT', 'Dự án', 'BUDGET_GROUP', '🚀', 30),
('EQUIPMENT', 'Mua sắm thiết bị', 'BUDGET_GROUP', '💻', 40),
('MAINTENANCE', 'Sửa chữa bảo trì', 'BUDGET_GROUP', '🔧', 50),
('TEL_INTERNET', 'Điện thoại, Internet', 'BUDGET_GROUP', '🌐', 60)
ON CONFLICT (type, code) DO UPDATE SET
    name = EXCLUDED.name,
    icon = EXCLUDED.icon;

-- 3. Seed budget categories (Loại chi phí) and link them to parents
-- We need IDs for the parents first.
-- Since this is a migration, we can use a subquery.

-- Đầu tư -> CAPEX
-- Định phí -> OPEX
-- Biến phí -> OPEX 
-- Đào tạo -> OPEX
-- Vendor -> OPEX

INSERT INTO public.app_categories (code, name, type, icon, sort_order, parent_id)
SELECT 'INVESTMENT', 'Đầu tư', 'BUDGET_CATEGORY', '📈', 10, id FROM public.app_categories WHERE type = 'BUDGET_GROUP' AND code = 'CAPEX'
ON CONFLICT (type, code) DO UPDATE SET parent_id = EXCLUDED.parent_id;

INSERT INTO public.app_categories (code, name, type, icon, sort_order, parent_id)
SELECT 'FIXED_COST', 'Định phí', 'BUDGET_CATEGORY', '📊', 20, id FROM public.app_categories WHERE type = 'BUDGET_GROUP' AND code = 'OPEX'
ON CONFLICT (type, code) DO UPDATE SET parent_id = EXCLUDED.parent_id;

INSERT INTO public.app_categories (code, name, type, icon, sort_order, parent_id)
SELECT 'VARIABLE_COST', 'Biến phí', 'BUDGET_CATEGORY', '📉', 30, id FROM public.app_categories WHERE type = 'BUDGET_GROUP' AND code = 'OPEX'
ON CONFLICT (type, code) DO UPDATE SET parent_id = EXCLUDED.parent_id;

INSERT INTO public.app_categories (code, name, type, icon, sort_order, parent_id)
SELECT 'TRAINING', 'Đào tạo', 'BUDGET_CATEGORY', '🎓', 40, id FROM public.app_categories WHERE type = 'BUDGET_GROUP' AND code = 'OPEX'
ON CONFLICT (type, code) DO UPDATE SET parent_id = EXCLUDED.parent_id;

INSERT INTO public.app_categories (code, name, type, icon, sort_order, parent_id)
SELECT 'VENDOR', 'Vendor', 'BUDGET_CATEGORY', '🏢', 50, id FROM public.app_categories WHERE type = 'BUDGET_GROUP' AND code = 'OPEX'
ON CONFLICT (type, code) DO UPDATE SET parent_id = EXCLUDED.parent_id;

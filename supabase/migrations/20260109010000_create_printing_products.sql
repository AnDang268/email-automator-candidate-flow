
-- Create printing_products table for bulk QR printing master data
CREATE EXTENSION IF NOT EXISTS moddatetime SCHEMA extensions;

CREATE TABLE IF NOT EXISTS public.printing_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    sku TEXT, -- Mã sản phẩm
    product_name TEXT, -- Tên sản phẩm
    lot_no TEXT, -- Lot No
    production_date TEXT, -- NSX (Text to allow flexible formats like dd/mm/yyyy)
    expiry_date TEXT, -- HSD
    vendor TEXT, -- Nhà cung cấp
    origin TEXT, -- Xuất xứ
    unit TEXT, -- Đơn vị tính
    import_batch_id TEXT, -- ID đợt import
    extra_data JSONB DEFAULT '{}'::jsonb -- For any other columns
);

-- Add RLS policies
ALTER TABLE public.printing_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for authenticated users" ON public.printing_products
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Enable insert access for authenticated users" ON public.printing_products
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Enable update access for authenticated users" ON public.printing_products
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Enable delete access for authenticated users" ON public.printing_products
    FOR DELETE
    TO authenticated
    USING (true);

-- Trigger for updated_at
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.printing_products
    FOR EACH ROW EXECUTE PROCEDURE moddatetime (updated_at);

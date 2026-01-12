-- Create printing_logs table for comprehensive history tracking
CREATE TABLE IF NOT EXISTS public.printing_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    product_id UUID REFERENCES public.printing_products(id) ON DELETE SET NULL,
    sku TEXT,
    product_name TEXT,
    print_qty INTEGER,
    printed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    printed_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- RLS
ALTER TABLE public.printing_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for authenticated users" ON public.printing_logs
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Enable insert access for authenticated users" ON public.printing_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

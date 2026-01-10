-- Create scan_logs table for Mobile Scanner V2
CREATE TABLE IF NOT EXISTS public.scan_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    raw_content TEXT NOT NULL,
    parsed_data JSONB, -- Stores extracted data like {"sku": "...", "lot": "..."}
    matched_product_id UUID REFERENCES public.printing_products(id),
    status TEXT DEFAULT 'pending', -- 'pending', 'matched', 'unmatched', 'processed'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.scan_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Users can insert their own logs
CREATE POLICY "Users can insert their own scan logs"
ON public.scan_logs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can view their own logs (optional, for history)
CREATE POLICY "Users can view their own scan logs"
ON public.scan_logs FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_scan_logs_created_at ON public.scan_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_scan_logs_user_id ON public.scan_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_printing_products_sku_lot ON public.printing_products(sku, lot_no);

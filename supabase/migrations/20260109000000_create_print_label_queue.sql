-- Create a table for the print queue
CREATE TABLE IF NOT EXISTS public.print_label_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    
    -- Print Job Info
    status TEXT DEFAULT 'PENDING', -- PENDING, PRINTED, CANCELLED
    printed_at TIMESTAMP WITH TIME ZONE,
    printed_by UUID REFERENCES auth.users(id),
    created_by UUID REFERENCES auth.users(id),
    
    -- Label Data
    product_code TEXT,
    product_name TEXT,
    lot_no TEXT,
    print_qty INTEGER DEFAULT 1,
    vendor_name TEXT,
    origin TEXT,
    production_date TEXT,
    expiry_date TEXT,
    
    -- Flexible content for dynamic templates
    qr_content_config JSONB DEFAULT '{}'::jsonb, -- configuration for what goes into QR
    extra_data JSONB DEFAULT '{}'::jsonb -- any other fields
);

-- RLS Policies
ALTER TABLE public.print_label_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read for authenticated users" ON public.print_label_queue
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Enable insert for authenticated users" ON public.print_label_queue
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users" ON public.print_label_queue
    FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Enable delete for authenticated users" ON public.print_label_queue
    FOR DELETE
    TO authenticated
    USING (true);

-- Create a helper function to update updated_at
CREATE EXTENSION IF NOT EXISTS moddatetime SCHEMA extensions;

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.print_label_queue
  FOR EACH ROW EXECUTE PROCEDURE moddatetime (updated_at);

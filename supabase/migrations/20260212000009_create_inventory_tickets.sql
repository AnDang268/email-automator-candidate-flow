-- Create inventory_tickets table
CREATE TABLE IF NOT EXISTS public.inventory_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse TEXT NOT NULL,
    check_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'open', -- 'open', 'completed'
    note TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create inventory_ticket_items table
CREATE TABLE IF NOT EXISTS public.inventory_ticket_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES public.inventory_tickets(id) ON DELETE CASCADE,
    sku TEXT,
    product_name TEXT,
    lot_no TEXT,
    quantity NUMERIC DEFAULT 1,
    unit TEXT,
    raw_content TEXT,
    scanned_at TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB
);

-- Enable RLS
ALTER TABLE public.inventory_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_ticket_items ENABLE ROW LEVEL SECURITY;

-- Policies for tickets
CREATE POLICY "Enable all access for authenticated users" ON public.inventory_tickets
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Policies for ticket items
CREATE POLICY "Enable all access for authenticated users" ON public.inventory_ticket_items
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_tickets_created_by ON public.inventory_tickets(created_by);
CREATE INDEX IF NOT EXISTS idx_ticket_items_ticket_id ON public.inventory_ticket_items(ticket_id);

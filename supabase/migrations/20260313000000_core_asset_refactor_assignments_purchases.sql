-- ============================================================================
-- CORE ASSET REFACTOR: Purchase Requests
-- Created: 2026-03-13
-- Purpose: Introduce a separate procurement module (purchase_requests).
-- (Note: asset_assignments was removed to reuse existing user_resources table)
-- ============================================================================

-- Create purchase_requests table
CREATE TABLE IF NOT EXISTS public.purchase_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    requester_id UUID REFERENCES public.profiles(id),
    department TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'PURCHASED')) DEFAULT 'DRAFT',
    total_estimated_cost DECIMAL(15,2),
    note TEXT,
    approved_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    approved_at TIMESTAMP WITH TIME ZONE,
    purchased_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for purchase_requests
CREATE INDEX IF NOT EXISTS idx_purchase_requests_requester_id ON public.purchase_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_status ON public.purchase_requests(status);

-- Create updated_at trigger for purchase_requests
CREATE OR REPLACE FUNCTION update_purchase_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_purchase_requests_updated_at
    BEFORE UPDATE ON public.purchase_requests
    FOR EACH ROW EXECUTE FUNCTION update_purchase_requests_updated_at();

-- Enable RLS for purchase_requests
ALTER TABLE public.purchase_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for purchase_requests
CREATE POLICY "purchase_requests_read_all" ON public.purchase_requests FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "purchase_requests_insert" ON public.purchase_requests FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "purchase_requests_update" ON public.purchase_requests FOR UPDATE USING (auth.role() = 'authenticated');

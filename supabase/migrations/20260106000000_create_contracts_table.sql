-- Create contracts table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS public.contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Corrected column names to match existing schema
    contract_title TEXT NOT NULL,
    contract_number TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

-- Policy for read access
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'contracts' AND policyname = 'Enable read access for all users'
    ) THEN
        CREATE POLICY "Enable read access for all users" ON public.contracts
            FOR SELECT USING (true);
    END IF;
END
$$;

-- Insert sample data (Using correct column names)
INSERT INTO public.contracts (contract_title, contract_number)
SELECT 'Hợp đồng lao động mẫu', 'HD-001'
WHERE NOT EXISTS (SELECT 1 FROM public.contracts);

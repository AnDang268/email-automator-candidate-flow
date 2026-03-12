-- Create credentials table for Credential Vault feature
CREATE TABLE IF NOT EXISTS public.credentials (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    tags TEXT[] DEFAULT '{}',
    expiry DATE,
    linked_asset TEXT,
    linked_employee TEXT,
    fields JSONB DEFAULT '[]'::jsonb,
    strength INTEGER DEFAULT 0,
    created_by TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Set up Row Level Security
ALTER TABLE public.credentials ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users full access (can refine strictly later if necessary)
CREATE POLICY "Allow authenticated full access to credentials"
    ON public.credentials
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

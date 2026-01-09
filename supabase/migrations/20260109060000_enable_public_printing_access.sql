-- Enable anonymous access for printing_products
-- This allows public users to view, insert, update, and delete printing products

-- Grant Usage on Schema
GRANT USAGE ON SCHEMA public TO anon;

-- Grant Table Permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.printing_products TO anon;

-- Update Policies to allow anon
-- Drop existing policies if they conflict or create new ones for anon
-- Since we have "Enable ... for authenticated users", we need concurrent policies for anon.

CREATE POLICY "Enable read access for anon" ON public.printing_products
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Enable insert access for anon" ON public.printing_products
    FOR INSERT
    TO anon
    WITH CHECK (true);

CREATE POLICY "Enable update access for anon" ON public.printing_products
    FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Enable delete access for anon" ON public.printing_products
    FOR DELETE
    TO anon
    USING (true);

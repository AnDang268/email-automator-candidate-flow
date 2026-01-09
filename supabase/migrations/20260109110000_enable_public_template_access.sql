-- Enable anonymous access for printing_templates
-- This allows public users (Portal) to insert and delete custom templates.

-- Grant Table Permissions
GRANT INSERT, DELETE ON TABLE public.printing_templates TO anon;

-- Update Policies to allow anon

-- INSERT Policy
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.printing_templates;
CREATE POLICY "Enable insert for all users" ON public.printing_templates
    FOR INSERT
    TO public 
    WITH CHECK (true);

-- DELETE Policy
DROP POLICY IF EXISTS "Enable delete for authenticated users only" ON public.printing_templates;
CREATE POLICY "Enable delete for all users" ON public.printing_templates
    FOR DELETE
    TO public
    USING (true);

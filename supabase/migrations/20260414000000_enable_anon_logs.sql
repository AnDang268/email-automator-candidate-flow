
-- Grant permissions on printing_logs to anon
GRANT SELECT, INSERT ON TABLE public.printing_logs TO anon;

-- Add RLS policies for anon
CREATE POLICY "Enable read access for anon" ON public.printing_logs
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Enable insert access for anon" ON public.printing_logs
    FOR INSERT
    TO anon
    WITH CHECK (true);

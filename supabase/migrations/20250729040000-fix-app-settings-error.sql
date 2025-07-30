-- Fix app.settings.supabase_anon_key error
-- ======================================

-- Drop the problematic function first
DROP FUNCTION IF EXISTS public.trigger_email_automation();

-- Create the corrected function with hardcoded anon key
CREATE OR REPLACE FUNCTION public.trigger_email_automation()
RETURNS trigger AS $$
BEGIN
    -- Gọi Edge Function để xử lý webhook
    PERFORM net.http_post(
        url := 'https://gfsokdunlgahmjdarwaf.supabase.co/functions/v1/process-email-automation',
        headers := jsonb_build_object(
            'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw',
            'Content-Type', 'application/json'
        ),
        body := '{}'
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comment for documentation
COMMENT ON FUNCTION public.trigger_email_automation() IS 'Fixed function that no longer uses app.settings.supabase_anon_key'; 
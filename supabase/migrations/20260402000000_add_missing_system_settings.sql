-- Migration: Add missing system settings for branding and handover
-- Date: 2026-04-02

-- 1. Ensure system_settings table exists (usually created in 20260106000005)
CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Insert missing branding keys if they don't exist
INSERT INTO public.system_settings (key, value, description)
VALUES 
('tflex_logo_url', 'https://gfsokdunlgahmjdarwaf.supabase.co/storage/v1/object/public/public_assets/tflex-logo.png', 'Logo URL for TFlex branding in print templates'),
('ktt_logo_url', 'https://gfsokdunlgahmjdarwaf.supabase.co/storage/v1/object/public/public_assets/ktt-logo.png', 'Logo URL for KTT branding in print templates'),
('handover_drive_url', 'https://drive.google.com/drive/folders/1EojM-or6zotsFVBNbjEnYPx-dgZM-WPe?hl=vi', 'Global Google Drive folder for handover documents')
ON CONFLICT (key) DO NOTHING;

-- 3. Ensure public read access
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Settings" ON public.system_settings;
CREATE POLICY "Public Read Settings" ON public.system_settings
FOR SELECT USING (true);

-- 4. Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';

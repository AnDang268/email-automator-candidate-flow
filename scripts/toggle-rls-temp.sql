-- Temporarily disable RLS to run migration script
ALTER TABLE public.contracts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_resources DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.basic_assets DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.network_devices DISABLE ROW LEVEL SECURITY;

PRINT 'RLS disabled for contracts, user_resources, basic_assets, network_devices.';

-- To re-enable, run the following:
-- ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.user_resources ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.basic_assets ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.network_devices ENABLE ROW LEVEL SECURITY;
-- PRINT 'RLS re-enabled for all tables.';

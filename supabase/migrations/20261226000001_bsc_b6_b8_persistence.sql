-- Ensure B6 KPI measures & B8 Action Plan / Projects persist in Supabase (no hardcoding)
CREATE TABLE IF NOT EXISTS public.bsc_kpi_measures (
  id TEXT PRIMARY KEY,
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  perspective TEXT NOT NULL,
  objective TEXT NOT NULL,
  kpi TEXT NOT NULL,
  definition TEXT DEFAULT '',
  owner_name TEXT DEFAULT '',
  report_type TEXT DEFAULT 'Báo cáo nhập tay',
  unit TEXT DEFAULT '%',
  direction TEXT DEFAULT 'positive',
  min_val NUMERIC DEFAULT 0,
  acceptable_val NUMERIC DEFAULT 0,
  target_val NUMERIC DEFAULT 0,
  max_val NUMERIC DEFAULT 0,
  actual_val NUMERIC DEFAULT 0,
  provider_dept TEXT DEFAULT '',
  frequency TEXT DEFAULT 'Quý',
  calc_method TEXT DEFAULT 'Tổng',
  notes TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_action_projects (
  id TEXT PRIMARY KEY,
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  kpi_id TEXT NOT NULL,
  name TEXT NOT NULL,
  owner_name TEXT DEFAULT '',
  deadline TEXT DEFAULT '2027-12-31',
  budget NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'Đang triển khai',
  action_note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.bsc_kpi_measures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bsc_action_projects ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bsc_kpi_measures' AND policyname = 'bsc_kpi_measures_all') THEN
    CREATE POLICY bsc_kpi_measures_all ON public.bsc_kpi_measures FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bsc_action_projects' AND policyname = 'bsc_action_projects_all') THEN
    CREATE POLICY bsc_action_projects_all ON public.bsc_action_projects FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

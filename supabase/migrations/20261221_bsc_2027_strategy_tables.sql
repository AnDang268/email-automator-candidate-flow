-- BSC 2027 Strategy & Measurement Tables (B5 Fishbone, B6 KPI Definitions, B7 Weight Allocations)
-- Safe idempotent migration (does not alter existing bod_quarterly_reports / bod_quarterly_tasks)

CREATE TABLE IF NOT EXISTS public.bsc_fishbone_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL DEFAULT 2027,
  company_code text NOT NULL DEFAULT 'CTY',
  perspective text NOT NULL,
  objective_title text NOT NULL,
  csf_title text NOT NULL,
  department_code text NOT NULL,
  kpi_title text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_kpi_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL DEFAULT 2027,
  department_code text NOT NULL,
  perspective text NOT NULL,
  objective_title text NOT NULL,
  kpi_name text NOT NULL,
  definition text,
  unit text DEFAULT '%',
  kpi_type text NOT NULL DEFAULT 'positive',
  min_val numeric,
  acceptable_val numeric,
  target_val numeric NOT NULL DEFAULT 100,
  max_val numeric,
  data_provider_dept text,
  frequency text DEFAULT 'Quý',
  calc_method text DEFAULT 'Lũy kế',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_weight_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL DEFAULT 2027,
  department_code text NOT NULL,
  perspective text NOT NULL,
  objective_title text,
  kpi_name text,
  weight_pct numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.bsc_fishbone_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bsc_kpi_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bsc_weight_allocations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'bsc_fishbone_nodes' AND policyname = 'Allow authenticated read bsc_fishbone_nodes'
  ) THEN
    CREATE POLICY "Allow authenticated read bsc_fishbone_nodes" ON public.bsc_fishbone_nodes FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'bsc_kpi_definitions' AND policyname = 'Allow authenticated read bsc_kpi_definitions'
  ) THEN
    CREATE POLICY "Allow authenticated read bsc_kpi_definitions" ON public.bsc_kpi_definitions FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'bsc_weight_allocations' AND policyname = 'Allow authenticated read bsc_weight_allocations'
  ) THEN
    CREATE POLICY "Allow authenticated read bsc_weight_allocations" ON public.bsc_weight_allocations FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

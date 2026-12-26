-- Phase 2 Full BSC Persistence (B4 Diagram, B6 Period Targets & Exceptions, B7 Config, B8 Kanban & Daily Reports, Workflow & BOD Comments)

CREATE TABLE IF NOT EXISTS public.strategy_map_nodes (
  id TEXT PRIMARY KEY,
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  objective_id TEXT NOT NULL,
  perspective TEXT NOT NULL,
  pos_x NUMERIC NOT NULL DEFAULT 0,
  pos_y NUMERIC NOT NULL DEFAULT 0,
  order_in_lane INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.strategy_map_edges (
  id TEXT PRIMARY KEY,
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  source_node_id TEXT NOT NULL,
  target_node_id TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_kpi_period_targets (
  id TEXT PRIMARY KEY,
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  kpi_id TEXT NOT NULL,
  period_type TEXT NOT NULL, -- 'quarter' | 'month'
  period_index INTEGER NOT NULL, -- 1..4 or 1..12
  min_val NUMERIC DEFAULT 0,
  acceptable_val NUMERIC DEFAULT 0,
  target_val NUMERIC DEFAULT 0,
  max_val NUMERIC DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_kpi_exceptions (
  id TEXT PRIMARY KEY,
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  name TEXT NOT NULL,
  definition TEXT DEFAULT '',
  direction TEXT DEFAULT 'positive',
  weight_percent NUMERIC DEFAULT 0,
  unit TEXT DEFAULT '%',
  min_val NUMERIC DEFAULT 0,
  acceptable_val NUMERIC DEFAULT 0,
  target_year NUMERIC DEFAULT 0,
  max_val NUMERIC DEFAULT 0,
  frequency TEXT DEFAULT 'Quý',
  calc_method TEXT DEFAULT 'Tổng',
  scope_depts TEXT DEFAULT '',
  scope_users TEXT DEFAULT '',
  q1_target NUMERIC DEFAULT 0,
  q2_target NUMERIC DEFAULT 0,
  q3_target NUMERIC DEFAULT 0,
  q4_target NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_weight_config (
  id TEXT PRIMARY KEY, -- e.g. 'KTT-2027'
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  single_primary_min NUMERIC NOT NULL DEFAULT 50,
  dual_primary_min NUMERIC NOT NULL DEFAULT 70,
  avg_deviation_max NUMERIC NOT NULL DEFAULT 5,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_workflow_states (
  id TEXT PRIMARY KEY, -- e.g. 'KTT-2027'
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  status TEXT NOT NULL DEFAULT 'Nháp', -- 'Nháp' | 'Chờ duyệt' | 'Đã duyệt' | 'Đã khóa'
  approval_levels INTEGER NOT NULL DEFAULT 1,
  last_reason TEXT DEFAULT '',
  updated_by TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_bod_comments (
  id TEXT PRIMARY KEY,
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  step_code TEXT NOT NULL,
  target_ref TEXT DEFAULT '',
  author_name TEXT DEFAULT 'BOD / CEO',
  content TEXT NOT NULL,
  resolved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bsc_project_kanban_columns (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  progress_pct NUMERIC DEFAULT 0,
  visible BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.bsc_daily_quick_reports (
  id TEXT PRIMARY KEY,
  company_code TEXT NOT NULL DEFAULT 'KTT',
  year INTEGER NOT NULL DEFAULT 2027,
  month INTEGER NOT NULL DEFAULT 12,
  task_name TEXT NOT NULL,
  target_val NUMERIC DEFAULT 1,
  frequency TEXT DEFAULT 'Ngày',
  daily_values JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now()
);

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'strategy_map_nodes',
    'strategy_map_edges',
    'bsc_kpi_period_targets',
    'bsc_kpi_exceptions',
    'bsc_weight_config',
    'bsc_workflow_states',
    'bsc_bod_comments',
    'bsc_project_kanban_columns',
    'bsc_daily_quick_reports'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = tbl AND policyname = tbl || '_all') THEN
      EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL USING (true) WITH CHECK (true);', tbl || '_all', tbl);
    END IF;
  END LOOP;
END $$;

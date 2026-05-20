-- =============================================================================
-- Migration: Fix Function Search Paths & Hardening RLS Policies
-- Date: 2026-05-20
-- =============================================================================

-- =============================================================================
-- SECTION 1: Fix mutable search_path (Security 0011)
-- =============================================================================

-- Set secure search path for trigger functions and general functions
ALTER FUNCTION public.switch_ai_provider(new_provider text) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_active_ai_provider_config() SET search_path = public, pg_temp;
ALTER FUNCTION public.exec_sql(sql_query text) SET search_path = public, pg_temp;
ALTER FUNCTION public.update_label_templates_updated_at_column() SET search_path = public, pg_temp;
ALTER FUNCTION public.update_assets_updated_at_column() SET search_path = public, pg_temp;
ALTER FUNCTION public.update_updated_at_column() SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.update_budget_spent() SET search_path = public, pg_temp;

-- =============================================================================
-- SECTION 2: Tighten RLS Policies (Security 0024)
-- =============================================================================

-- 1. Table: public.ai_providers
DROP POLICY IF EXISTS "ai_providers_manage_policy" ON public.ai_providers;
DROP POLICY IF EXISTS "Allow authenticated users to view AI providers" ON public.ai_providers;
DROP POLICY IF EXISTS "Allow authenticated users to create AI providers" ON public.ai_providers;
DROP POLICY IF EXISTS "Allow authenticated users to update AI providers" ON public.ai_providers;
DROP POLICY IF EXISTS "Allow authenticated users to delete inactive AI providers" ON public.ai_providers;
DROP POLICY IF EXISTS "Allow public to view AI providers" ON public.ai_providers;
DROP POLICY IF EXISTS "ai_providers_select_policy" ON public.ai_providers;
DROP POLICY IF EXISTS "ai_providers_select_public_policy" ON public.ai_providers;
DROP POLICY IF EXISTS "ai_providers_modify_admin_policy" ON public.ai_providers;

CREATE POLICY "ai_providers_select_policy" ON public.ai_providers
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "ai_providers_select_public_policy" ON public.ai_providers
  FOR SELECT TO anon, public USING (true);

CREATE POLICY "ai_providers_modify_admin_policy" ON public.ai_providers
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- 2. Table: public.credentials
DROP POLICY IF EXISTS "Allow authenticated full access to credentials" ON public.credentials;
DROP POLICY IF EXISTS "credentials_select_policy" ON public.credentials;
DROP POLICY IF EXISTS "credentials_modify_policy" ON public.credentials;

CREATE POLICY "credentials_select_policy" ON public.credentials
  FOR SELECT TO authenticated USING (
    created_by = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

CREATE POLICY "credentials_modify_policy" ON public.credentials
  FOR ALL TO authenticated USING (
    created_by = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  ) WITH CHECK (
    created_by = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- 3. Table: public.calendar_events
DROP POLICY IF EXISTS "calendar_events_manage_policy" ON public.calendar_events;
DROP POLICY IF EXISTS "calendar_events_select_policy" ON public.calendar_events;
DROP POLICY IF EXISTS "calendar_events_insert_policy" ON public.calendar_events;
DROP POLICY IF EXISTS "calendar_events_modify_policy" ON public.calendar_events;
DROP POLICY IF EXISTS "calendar_events_delete_policy" ON public.calendar_events;

CREATE POLICY "calendar_events_select_policy" ON public.calendar_events
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "calendar_events_insert_policy" ON public.calendar_events
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "calendar_events_modify_policy" ON public.calendar_events
  FOR UPDATE TO authenticated USING (
    organizer_id = (SELECT auth.uid())
    OR created_by = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  ) WITH CHECK (
    organizer_id = (SELECT auth.uid())
    OR created_by = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

CREATE POLICY "calendar_events_delete_policy" ON public.calendar_events
  FOR DELETE TO authenticated USING (
    organizer_id = (SELECT auth.uid())
    OR created_by = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- 4. Table: public.candidate_evaluations
DROP POLICY IF EXISTS "Users can create evaluations" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "Users can view all evaluations" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "Authenticated users can delete evaluations" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "Users can update own recent evaluations" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "candidate_evaluations_select_policy" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "candidate_evaluations_insert_policy" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "candidate_evaluations_update_policy" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "candidate_evaluations_delete_policy" ON public.candidate_evaluations;

CREATE POLICY "candidate_evaluations_select_policy" ON public.candidate_evaluations
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "candidate_evaluations_insert_policy" ON public.candidate_evaluations
  FOR INSERT TO authenticated WITH CHECK (
    (SELECT auth.uid()) = evaluator_id
  );

CREATE POLICY "candidate_evaluations_update_policy" ON public.candidate_evaluations
  FOR UPDATE TO authenticated USING (
    (SELECT auth.uid()) = evaluator_id
  ) WITH CHECK (
    (SELECT auth.uid()) = evaluator_id
  );

CREATE POLICY "candidate_evaluations_delete_policy" ON public.candidate_evaluations
  FOR DELETE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- 5. MISA Master Data Tables

-- dim_customers
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_customers;
DROP POLICY IF EXISTS "dim_customers_select_policy" ON public.dim_customers;
DROP POLICY IF EXISTS "dim_customers_modify_policy" ON public.dim_customers;

CREATE POLICY "dim_customers_select_policy" ON public.dim_customers FOR SELECT TO authenticated USING (true);
CREATE POLICY "dim_customers_modify_policy" ON public.dim_customers FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
);

-- inventory_warehouses
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.inventory_warehouses;
DROP POLICY IF EXISTS "inventory_warehouses_select_policy" ON public.inventory_warehouses;
DROP POLICY IF EXISTS "inventory_warehouses_modify_policy" ON public.inventory_warehouses;

CREATE POLICY "inventory_warehouses_select_policy" ON public.inventory_warehouses FOR SELECT TO authenticated USING (true);
CREATE POLICY "inventory_warehouses_modify_policy" ON public.inventory_warehouses FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
);

-- dim_products
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_products;
DROP POLICY IF EXISTS "dim_products_select_policy" ON public.dim_products;
DROP POLICY IF EXISTS "dim_products_modify_policy" ON public.dim_products;

CREATE POLICY "dim_products_select_policy" ON public.dim_products FOR SELECT TO authenticated USING (true);
CREATE POLICY "dim_products_modify_policy" ON public.dim_products FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
);

-- dim_product_groups
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_product_groups;
DROP POLICY IF EXISTS "dim_product_groups_select_policy" ON public.dim_product_groups;
DROP POLICY IF EXISTS "dim_product_groups_modify_policy" ON public.dim_product_groups;

CREATE POLICY "dim_product_groups_select_policy" ON public.dim_product_groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "dim_product_groups_modify_policy" ON public.dim_product_groups FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
);

-- dim_customer_groups
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_customer_groups;
DROP POLICY IF EXISTS "dim_customer_groups_select_policy" ON public.dim_customer_groups;
DROP POLICY IF EXISTS "dim_customer_groups_modify_policy" ON public.dim_customer_groups;

CREATE POLICY "dim_customer_groups_select_policy" ON public.dim_customer_groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "dim_customer_groups_modify_policy" ON public.dim_customer_groups FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
);

-- dim_units
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.dim_units;
DROP POLICY IF EXISTS "dim_units_select_policy" ON public.dim_units;
DROP POLICY IF EXISTS "dim_units_modify_policy" ON public.dim_units;

CREATE POLICY "dim_units_select_policy" ON public.dim_units FOR SELECT TO authenticated USING (true);
CREATE POLICY "dim_units_modify_policy" ON public.dim_units FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
);

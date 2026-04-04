-- Migration: Additional Performance Indexes (Index Advisor Suggestions)
-- Date: 2026-04-04
-- Source: Supabase pg_stat_statements + index_advisor auto-suggestions

-- 1. printing_products: ORDER BY import_idx (cost 2228 → 394)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_printing_products_import_idx
  ON public.printing_products USING btree (import_idx);

-- Also add compound index for status filter + import_idx sort (the actual query pattern)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_printing_products_status_import_idx
  ON public.printing_products USING btree (status, import_idx ASC);

-- 2. inventory_warehouses: ORDER BY name WHERE is_active (cost 27 → 4)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_inventory_warehouses_name
  ON public.inventory_warehouses USING btree (name);

-- Compound index for the actual query: WHERE is_active = true ORDER BY name
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_inventory_warehouses_active_name
  ON public.inventory_warehouses USING btree (is_active, name ASC);

-- 3. user_resources: license_key lookup (suggested by advisor)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_resources_license_key
  ON public.user_resources USING btree (license_key)
  WHERE license_key IS NOT NULL;

-- Also add allocated_date DESC for the ORDER BY in the list query
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_resources_allocated_date
  ON public.user_resources USING btree (allocated_date DESC);

-- 4. docsign_templates: WHERE is_active ORDER BY name (cost 16 → 3)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_docsign_templates_active_name
  ON public.docsign_templates USING btree (is_active, name ASC);

-- 5. profiles: WHERE is_system_user ORDER BY created_at DESC (cost 2.28 → 0.54)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_profiles_system_user_created
  ON public.profiles USING btree (is_system_user, created_at DESC)
  WHERE is_system_user = false;

-- Also general created_at index as suggested
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_profiles_created_at
  ON public.profiles USING btree (created_at DESC);

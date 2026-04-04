-- Migration: Performance Optimization Indexes
-- Date: 2026-04-04
-- Purpose: Fix slow queries identified in pg_stat_statements

-- 1. company_wiki_posts: ORDER BY created_at DESC is slow (mean 704ms)
--    Add a BRIN index (efficient for time-sequential data) + standard BTREE
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_company_wiki_posts_created_at_desc
  ON public.company_wiki_posts (created_at DESC);

-- Also index by status + created_at for filtered list views 
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_company_wiki_posts_status_created
  ON public.company_wiki_posts (status, created_at DESC)
  WHERE status IS NOT NULL;

-- 2. budget_items: common query patterns
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_budget_items_year_status
  ON public.budget_items (year, status);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_budget_items_year_parent_cat
  ON public.budget_items (year, parent_category);

-- 3. purchase_requests: budget_item_id lookups (used in actual_spent calc)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_purchase_requests_budget_item
  ON public.purchase_requests (budget_item_id, status)
  WHERE budget_item_id IS NOT NULL;

-- 4. asset_maintenance_logs: budget_item_id lookups
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_asset_maint_logs_budget_item
  ON public.asset_maintenance_logs (budget_item_id, status)
  WHERE budget_item_id IS NOT NULL;

-- 5. assets: budget_item_id lookups
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_assets_budget_item
  ON public.assets (budget_item_id)
  WHERE budget_item_id IS NOT NULL;

-- 6. user_resources: budget_item_id lookups
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_resources_budget_item
  ON public.user_resources (budget_item_id)
  WHERE budget_item_id IS NOT NULL;

-- 7. company_wiki_posts: title search and department filter
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_company_wiki_posts_dept_created
  ON public.company_wiki_posts (department_id, created_at DESC)
  WHERE department_id IS NOT NULL;

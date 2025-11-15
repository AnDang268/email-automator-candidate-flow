-- Fix Function Search Path Mutable Security Warnings
-- This migration adds SET search_path = '' to all functions to prevent search path hijacking attacks
-- Reference: https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable

-- Helper function to safely alter function search_path
DO $$
DECLARE
    func_record RECORD;
BEGIN
    -- ============================================================================
    -- AI Provider Functions
    -- ============================================================================

    -- switch_ai_provider
    BEGIN
        ALTER FUNCTION public.switch_ai_provider SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function switch_ai_provider does not exist, skipping...';
    END;

    -- get_active_ai_provider_config
    BEGIN
        ALTER FUNCTION public.get_active_ai_provider_config() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_active_ai_provider_config does not exist, skipping...';
    END;

    -- update_ai_providers_updated_at
    BEGIN
        ALTER FUNCTION public.update_ai_providers_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_ai_providers_updated_at does not exist, skipping...';
    END;

    -- migrate_ai_providers_list_to_rows
    BEGIN
        ALTER FUNCTION public.migrate_ai_providers_list_to_rows() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function migrate_ai_providers_list_to_rows does not exist, skipping...';
    END;

    -- ============================================================================
    -- AI Mapping Configuration Functions
    -- ============================================================================

    -- update_ai_mapping_stats
    BEGIN
        ALTER FUNCTION public.update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_ai_mapping_stats does not exist, skipping...';
    END;

    -- update_ai_mapping_config_updated_at
    BEGIN
        ALTER FUNCTION public.update_ai_mapping_config_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_ai_mapping_config_updated_at does not exist, skipping...';
    END;

    -- get_active_ai_mapping_config
    BEGIN
        ALTER FUNCTION public.get_active_ai_mapping_config() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_active_ai_mapping_config does not exist, skipping...';
    END;

    -- ============================================================================
    -- AI Prompts Functions
    -- ============================================================================

    -- update_ai_prompts_updated_at
    BEGIN
        ALTER FUNCTION public.update_ai_prompts_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_ai_prompts_updated_at does not exist, skipping...';
    END;

    -- ============================================================================
    -- Candidate Evaluation Functions
    -- ============================================================================

    -- update_candidate_evaluations_updated_at
    BEGIN
        ALTER FUNCTION public.update_candidate_evaluations_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_candidate_evaluations_updated_at does not exist, skipping...';
    END;

    -- get_candidate_quality_by_source
    BEGIN
        ALTER FUNCTION public.get_candidate_quality_by_source(TEXT, DATE, DATE) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_candidate_quality_by_source does not exist, skipping...';
    END;

    -- get_candidate_evaluation_summary
    BEGIN
        ALTER FUNCTION public.get_candidate_evaluation_summary(UUID) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_candidate_evaluation_summary does not exist, skipping...';
    END;

    -- get_evaluator_statistics
    BEGIN
        ALTER FUNCTION public.get_evaluator_statistics(UUID, INTEGER) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_evaluator_statistics does not exist, skipping...';
    END;

    -- get_rejection_analysis
    BEGIN
        ALTER FUNCTION public.get_rejection_analysis(DATE, DATE, TEXT) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_rejection_analysis does not exist, skipping...';
    END;

    -- get_recruitment_funnel_analytics
    BEGIN
        ALTER FUNCTION public.get_recruitment_funnel_analytics(DATE, DATE) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_recruitment_funnel_analytics does not exist, skipping...';
    END;

    -- compare_evaluator_performance
    BEGIN
        ALTER FUNCTION public.compare_evaluator_performance(UUID[], DATE, DATE) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function compare_evaluator_performance does not exist, skipping...';
    END;

    -- ============================================================================
    -- Interview Routing Functions
    -- ============================================================================

    -- get_candidate_routing_template
    BEGIN
        ALTER FUNCTION public.get_candidate_routing_template(UUID) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_candidate_routing_template does not exist, skipping...';
    END;

    -- get_routing_template_rounds
    BEGIN
        ALTER FUNCTION public.get_routing_template_rounds(UUID) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function get_routing_template_rounds does not exist, skipping...';
    END;

    -- update_interview_routing_rules_updated_at
    BEGIN
        ALTER FUNCTION public.update_interview_routing_rules_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_interview_routing_rules_updated_at does not exist, skipping...';
    END;

    -- set_default_display_order
    BEGIN
        ALTER FUNCTION public.set_default_display_order() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function set_default_display_order does not exist, skipping...';
    END;

    -- ============================================================================
    -- Asset Management Functions
    -- ============================================================================

    -- update_basic_assets_updated_at
    BEGIN
        ALTER FUNCTION public.update_basic_assets_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_basic_assets_updated_at does not exist, skipping...';
    END;

    -- calculate_warranty_days
    BEGIN
        ALTER FUNCTION public.calculate_warranty_days() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function calculate_warranty_days does not exist, skipping...';
    END;

    -- auto_parse_asset_specs
    BEGIN
        ALTER FUNCTION public.auto_parse_asset_specs() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function auto_parse_asset_specs does not exist, skipping...';
    END;

    -- parse_ram_from_specs
    BEGIN
        ALTER FUNCTION public.parse_ram_from_specs(TEXT) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function parse_ram_from_specs does not exist, skipping...';
    END;

    -- parse_storage_from_specs
    BEGIN
        ALTER FUNCTION public.parse_storage_from_specs(TEXT) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function parse_storage_from_specs does not exist, skipping...';
    END;

    -- has_ssd_in_specs
    BEGIN
        ALTER FUNCTION public.has_ssd_in_specs(TEXT) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function has_ssd_in_specs does not exist, skipping...';
    END;

    -- auto_update_quantity_available
    BEGIN
        ALTER FUNCTION public.auto_update_quantity_available() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function auto_update_quantity_available does not exist, skipping...';
    END;

    -- ============================================================================
    -- Contract Management Functions
    -- ============================================================================

    -- update_contracts_updated_at
    BEGIN
        ALTER FUNCTION public.update_contracts_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_contracts_updated_at does not exist, skipping...';
    END;

    -- calculate_contract_days_until_expiry
    BEGIN
        ALTER FUNCTION public.calculate_contract_days_until_expiry() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function calculate_contract_days_until_expiry does not exist, skipping...';
    END;

    -- update_contract_notifications_updated_at
    BEGIN
        ALTER FUNCTION public.update_contract_notifications_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_contract_notifications_updated_at does not exist, skipping...';
    END;

    -- schedule_contract_expiry_notification
    BEGIN
        ALTER FUNCTION public.schedule_contract_expiry_notification(UUID, INTEGER) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function schedule_contract_expiry_notification does not exist, skipping...';
    END;

    -- ============================================================================
    -- User Resources Functions
    -- ============================================================================

    -- update_user_resources_updated_at
    BEGIN
        ALTER FUNCTION public.update_user_resources_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_user_resources_updated_at does not exist, skipping...';
    END;

    -- calculate_resource_days_until_expiry
    BEGIN
        ALTER FUNCTION public.calculate_resource_days_until_expiry() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function calculate_resource_days_until_expiry does not exist, skipping...';
    END;

    -- ============================================================================
    -- Network Devices Functions
    -- ============================================================================

    -- update_network_devices_updated_at
    BEGIN
        ALTER FUNCTION public.update_network_devices_updated_at() SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function update_network_devices_updated_at does not exist, skipping...';
    END;

    -- ============================================================================
    -- Permission & Security Functions
    -- ============================================================================

    -- check_permission
    BEGIN
        ALTER FUNCTION public.check_permission(TEXT) SET search_path = '';
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'Function check_permission does not exist, skipping...';
    END;

END $$;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON SCHEMA public IS 'All functions have been updated with SET search_path = '''' to prevent search path hijacking attacks';

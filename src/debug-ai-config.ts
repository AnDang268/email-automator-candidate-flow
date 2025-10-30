/**
 * Debug script to check AI configuration data in database
 */
import { supabase } from '@/integrations/supabase/client';

async function debugAIConfig() {
  console.log('🔍 Starting AI Config Debug...');

  // 1. Check ai.active_provider
  const { data: activeProvider, error: activeError } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ai.active_provider')
    .maybeSingle();

  console.log('🔍 Active Provider Config:', {
    data: activeProvider,
    error: activeError
  });

  // 2. Check ai_providers_list
  const { data: providersList, error: providersError } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ai_providers_list')
    .maybeSingle();

  console.log('🔍 Providers List Config:', {
    data: providersList,
    error: providersError,
    valueType: typeof providersList?.value,
    parsedValue: providersList?.value ? JSON.parse(providersList.value) : null
  });

  // 3. Check all AI-related configs
  const { data: allAIConfigs, error: allError } = await supabase
    .from('app_config')
    .select('*')
    .ilike('key', 'ai%')
    .order('key');

  console.log('🔍 All AI Configs:', {
    count: allAIConfigs?.length,
    configs: allAIConfigs,
    error: allError
  });

  // 4. Check system status specifically
  const { data: systemConfigs, error: systemError } = await supabase
    .from('app_config')
    .select('*')
    .in('key', [
      'ai.cv_parsing_enabled',
      'ai.email_generation_enabled', 
      'ai.content_enhancement_enabled',
      'ai.auto_candidate_scoring_enabled'
    ]);

  console.log('🔍 System Feature Configs:', {
    configs: systemConfigs,
    error: systemError
  });
}

// Export function for use in component
export { debugAIConfig };
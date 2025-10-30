/**
 * Debug script to check OCR configurations in proper database tables
 */
import { supabase } from '@/integrations/supabase/client';

async function debugOCRConfig() {
  console.log('🔍 Starting OCR Config Debug (using proper OCR tables)...');

  try {
    // 1. Check ocr_provider_configs table
    const { data: providerConfigs, error: providerError } = await supabase
      .from('ocr_provider_configs')
      .select('*')
      .order('provider_id');

    console.log('🔍 OCR Provider Configs:', {
      count: providerConfigs?.length,
      providers: providerConfigs,
      error: providerError
    });

    // 2. Check ocr_instance_configs table
    const { data: instanceConfigs, error: instanceError } = await supabase
      .from('ocr_instance_configs')
      .select(`
        *,
        provider_config:ocr_provider_configs(*)
      `)
      .order('created_at');

    console.log('🔍 OCR Instance Configs:', {
      count: instanceConfigs?.length,
      instances: instanceConfigs,
      error: instanceError
    });

    // 3. Check for active instances
    const { data: activeInstances, error: activeError } = await supabase
      .from('ocr_instance_configs')
      .select(`
        *,
        provider_config:ocr_provider_configs(*)
      `)
      .eq('is_active', true);

    console.log('🔍 Active OCR Instances:', {
      count: activeInstances?.length,
      instances: activeInstances,
      error: activeError
    });

    // 4. Check for default provider
    const { data: defaultProvider, error: defaultError } = await supabase
      .from('ocr_provider_configs')
      .select('*')
      .eq('is_default', true)
      .single();

    console.log('🔍 Default OCR Provider:', {
      provider: defaultProvider,
      error: defaultError
    });

    // 5. Legacy check - app_config OCR entries (should be minimal now)
    const { data: legacyConfigs, error: legacyError } = await supabase
      .from('app_config')
      .select('*')
      .ilike('key', 'ocr%')
      .order('key');

    console.log('🔍 Legacy OCR configs in app_config:', {
      count: legacyConfigs?.length,
      configs: legacyConfigs,
      error: legacyError
    });

  } catch (error) {
    console.error('❌ Debug OCR config error:', error);
  }
}

// Export function for use in component
export { debugOCRConfig };
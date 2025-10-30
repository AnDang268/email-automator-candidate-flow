/**
 * Debug script to check OCR configurations in database
 */
import { supabase } from '@/integrations/supabase/client';

async function debugOCRConfig() {
  console.log('🔍 Starting OCR Config Debug...');

  try {
    // 1. Check all OCR-related configs in app_config
    const { data: ocrConfigs, error: ocrError } = await supabase
      .from('app_config')
      .select('*')
      .ilike('key', 'ocr%')
      .order('key');

    console.log('🔍 OCR Configs in app_config:', {
      count: ocrConfigs?.length,
      configs: ocrConfigs,
      error: ocrError
    });

    // 2. Check for any OCR provider data
    const { data: allConfigs, error: allError } = await supabase
      .from('app_config')
      .select('*')
      .or('key.ilike.%ocr%,key.ilike.%tesseract%,key.ilike.%compdf%')
      .order('key');

    console.log('🔍 All OCR-related configs:', {
      count: allConfigs?.length,
      configs: allConfigs,
      error: allError
    });

    // 3. Check for specific OCR provider entries instead of RPC
    const { data: providerEntries, error: providerError } = await supabase
      .from('app_config')
      .select('*')
      .in('key', [
        'ocr.active_provider',
        'ocr.compdf.enabled',
        'ocr.tesseract.enabled', 
        'ocr.ocr_space.enabled',
        'ocr.google_vision.enabled'
      ]);

    console.log('🔍 Specific OCR provider entries:', {
      entries: providerEntries,
      error: providerError
    });

  } catch (error) {
    console.error('❌ Debug OCR config error:', error);
  }
}

// Export function for use in component
export { debugOCRConfig };
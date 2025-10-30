import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkConfigs() {
  console.log('🔍 === CHECKING AI & OCR CONFIGURATIONS ===\n');

  // 1. Check AI provider configs
  console.log('📊 1. AI Provider Configs:');
  const { data: aiProvidersList, error: aiError } = await supabase
    .from('app_config')
    .select('key, value, category')
    .eq('key', 'ai_providers_list')
    .maybeSingle();

  if (aiError) {
    console.error('❌ Error fetching ai_providers_list:', aiError);
  } else if (aiProvidersList) {
    console.log('✅ ai_providers_list found:');
    try {
      const parsed = typeof aiProvidersList.value === 'string'
        ? JSON.parse(aiProvidersList.value)
        : aiProvidersList.value;
      console.log(JSON.stringify(parsed, null, 2));
    } catch (e) {
      console.log('Raw value:', aiProvidersList.value);
    }
  } else {
    console.log('⚠️ No ai_providers_list found');
  }

  // 2. Check active AI provider
  console.log('\n📊 2. Active AI Provider:');
  const { data: activeProvider, error: activeError } = await supabase
    .from('app_config')
    .select('key, value')
    .eq('key', 'ai.active_provider')
    .maybeSingle();

  if (activeError) {
    console.error('❌ Error:', activeError);
  } else if (activeProvider) {
    console.log('✅ Active provider:', activeProvider.value);
  } else {
    console.log('⚠️ No active provider set');
  }

  // 3. Check AI feature flags
  console.log('\n📊 3. AI Feature Flags:');
  const { data: aiFeatures, error: featuresError } = await supabase
    .from('app_config')
    .select('key, value')
    .or('key.eq.ai.cv_parsing_enabled,key.eq.ai.email_generation_enabled,key.eq.ai.content_enhancement_enabled');

  if (featuresError) {
    console.error('❌ Error:', featuresError);
  } else {
    console.log('Features:', aiFeatures);
  }

  // 4. Check OCR provider configs
  console.log('\n📊 4. OCR Provider Configs:');
  const { data: ocrProviders, error: ocrError } = await supabase
    .from('ocr_provider_configs')
    .select('provider_id, display_name, enabled, is_default, priority')
    .order('priority');

  if (ocrError) {
    console.error('❌ Error fetching OCR providers:', ocrError);
  } else if (ocrProviders && ocrProviders.length > 0) {
    console.log('✅ OCR Providers:');
    ocrProviders.forEach(p => {
      console.log(`  - ${p.display_name} (${p.provider_id}): enabled=${p.enabled}, default=${p.is_default}, priority=${p.priority}`);
    });
  } else {
    console.log('⚠️ No OCR provider configs found');
  }

  // 5. Check OCR instances
  console.log('\n📊 5. OCR Instance Configs:');
  const { data: ocrInstances, error: instanceError } = await supabase
    .from('ocr_instance_configs')
    .select('instance_name, enabled, is_default, use_ai_analysis, ai_provider, ai_model')
    .order('priority');

  if (instanceError) {
    console.error('❌ Error fetching OCR instances:', instanceError);
  } else if (ocrInstances && ocrInstances.length > 0) {
    console.log('✅ OCR Instances:');
    ocrInstances.forEach(i => {
      console.log(`  - ${i.instance_name}: enabled=${i.enabled}, default=${i.is_default}, AI=${i.use_ai_analysis} (${i.ai_provider}/${i.ai_model})`);
    });
  } else {
    console.log('⚠️ No OCR instance configs found');
  }

  // 6. Check if aiProviderService.generateContent exists
  console.log('\n📊 6. Checking aiProviderService.generateContent method:');
  try {
    const { aiProviderService } = await import('./src/services/aiProviderService.ts');
    console.log('✅ aiProviderService imported successfully');
    console.log('Available methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(aiProviderService)));

    if (typeof aiProviderService.generateContent === 'function') {
      console.log('✅ generateContent method exists');
    } else {
      console.log('❌ generateContent method NOT found');
    }
  } catch (e) {
    console.error('❌ Error importing aiProviderService:', e.message);
  }

  console.log('\n=== END OF CHECK ===');
}

checkConfigs().catch(console.error);

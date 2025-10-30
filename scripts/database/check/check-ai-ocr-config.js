import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

console.log(`🔑 Using ${process.env.SUPABASE_SERVICE_ROLE_KEY ? 'SERVICE ROLE' : 'ANON'} key for database access\n`);

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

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
  } else if (aiProvidersList && aiProvidersList.value) {
    console.log('✅ ai_providers_list found');
    try {
      const parsed = typeof aiProvidersList.value === 'string'
        ? JSON.parse(aiProvidersList.value)
        : aiProvidersList.value;

      if (Array.isArray(parsed)) {
        console.log(`Total providers: ${parsed.length}`);
        parsed.forEach((p, i) => {
          console.log(`  ${i+1}. ${p.name} (${p.model}): ${p.enabled ? '✅ Enabled' : '❌ Disabled'}`);
          if (p.enabled && p.apiKey) {
            console.log(`     API Key: ${p.apiKey.substring(0, 10)}...`);
          }
        });
      } else {
        console.log('⚠️ Value is not an array:', typeof parsed);
      }
    } catch (e) {
      console.log('⚠️ Failed to parse value:', e.message);
      console.log('Raw value type:', typeof aiProvidersList.value);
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

  // 6. Check UniversalAIManager (correct service for AI generation)
  console.log('\n📊 6. Checking UniversalAIManager:');
  try {
    const { UniversalAIManager } = await import('../../../src/services/ai/UniversalAIManager.ts');
    console.log('✅ UniversalAIManager imported successfully');

    const aiManager = UniversalAIManager.getInstance();
    console.log('✅ getInstance() works');
    console.log('Available methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(aiManager)));

    if (typeof aiManager.generateContent === 'function') {
      console.log('✅ generateContent method exists');
    } else {
      console.log('❌ generateContent method NOT found');
    }
  } catch (e) {
    console.error('❌ Error:', e.message);
  }

  console.log('\n=== END OF CHECK ===');
}

checkConfigs().catch(console.error);

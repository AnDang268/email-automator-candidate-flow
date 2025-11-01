/**
 * COMPREHENSIVE SYSTEM CHECK
 * Check actual database state for AI, OCR, and Import configurations
 * NO reliance on migrations - direct database inspection
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function comprehensiveCheck() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🔍 COMPREHENSIVE SYSTEM CHECK');
  console.log('═══════════════════════════════════════════════════════════\n');

  // ============================================================================
  // 1. CHECK AI PROVIDER CONFIGURATION
  // ============================================================================
  console.log('📊 1. AI PROVIDER CONFIGURATION');
  console.log('───────────────────────────────────────────────────────────');

  const { data: aiConfigs, error: aiError } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, category, is_active')
    .like('key', 'ai.%')
    .order('key');

  if (aiError) {
    console.log('❌ Error fetching AI configs:', aiError.message);
  } else if (!aiConfigs || aiConfigs.length === 0) {
    console.log('❌ NO AI configurations found in app_config');
  } else {
    console.log(`✅ Found ${aiConfigs.length} AI configuration entries\n`);

    // Group by provider
    const providers = new Map<string, any[]>();
    aiConfigs.forEach(config => {
      if (config.key.startsWith('ai.providers.')) {
        const parts = config.key.split('.');
        const providerId = parts[2];
        if (!providers.has(providerId)) {
          providers.set(providerId, []);
        }
        providers.get(providerId)!.push(config);
      }
    });

    if (providers.size > 0) {
      console.log(`   🤖 AI Providers (${providers.size}):`);
      providers.forEach((configs, providerId) => {
        const enabled = configs.find(c => c.key.endsWith('.enabled'))?.value === 'true';
        const model = configs.find(c => c.key.endsWith('.model'))?.value;
        const hasApiKey = !!configs.find(c => c.key.endsWith('.api_key'))?.encrypted_value;
        const status = enabled ? (hasApiKey ? '✅ ACTIVE' : '⚠️  NO API KEY') : '⚪ DISABLED';

        console.log(`      ${status} ${providerId} (${model || 'N/A'})`);
        console.log(`         Settings: ${configs.length} configs`);
      });
    }

    // Check active provider
    const activeProvider = aiConfigs.find(c => c.key === 'ai.active_provider');
    if (activeProvider) {
      console.log(`\n   📌 Active Provider: ${activeProvider.value}`);
    }
  }

  // ============================================================================
  // 2. CHECK OCR PROVIDER CONFIGURATION
  // ============================================================================
  console.log('\n📊 2. OCR PROVIDER CONFIGURATION');
  console.log('───────────────────────────────────────────────────────────');

  const { data: ocrConfigs, error: ocrError } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, category, is_active')
    .like('key', 'ocr.%')
    .order('key');

  if (ocrError) {
    console.log('❌ Error fetching OCR configs:', ocrError.message);
  } else if (!ocrConfigs || ocrConfigs.length === 0) {
    console.log('❌ NO OCR configurations found in app_config');
  } else {
    console.log(`✅ Found ${ocrConfigs.length} OCR configuration entries\n`);

    // Group by provider
    const ocrProviders = new Map<string, any[]>();
    ocrConfigs.forEach(config => {
      if (config.key.startsWith('ocr.providers.')) {
        const parts = config.key.split('.');
        const providerId = parts[2];
        if (!ocrProviders.has(providerId)) {
          ocrProviders.set(providerId, []);
        }
        ocrProviders.get(providerId)!.push(config);
      }
    });

    if (ocrProviders.size > 0) {
      console.log(`   📷 OCR Providers (${ocrProviders.size}):`);
      ocrProviders.forEach((configs, providerId) => {
        const enabled = configs.find(c => c.key.endsWith('.enabled'))?.value === 'true';
        const hasApiKey = !!configs.find(c => c.key.endsWith('.api_key'))?.encrypted_value;
        const status = enabled ? (hasApiKey ? '✅ ACTIVE' : '⚠️  NO API KEY') : '⚪ DISABLED';

        console.log(`      ${status} ${providerId}`);
        console.log(`         Settings: ${configs.length} configs`);
      });
    }
  }

  // ============================================================================
  // 3. CHECK AI MAPPING CONFIGURATION
  // ============================================================================
  console.log('\n📊 3. AI MAPPING CONFIGURATION');
  console.log('───────────────────────────────────────────────────────────');

  const { data: aiMappingConfigs, error: aiMappingError, count: aiMappingCount } = await supabase
    .from('ai_mapping_config')
    .select('*', { count: 'exact' })
    .order('field_name');

  if (aiMappingError) {
    console.log('❌ Error fetching ai_mapping_config:', aiMappingError.message);
  } else if (aiMappingCount === 0) {
    console.log('❌ NO AI mapping configurations found');
  } else {
    console.log(`✅ Found ${aiMappingCount} AI mapping rules\n`);

    aiMappingConfigs?.slice(0, 10).forEach(mapping => {
      const autoTrigger = mapping.auto_trigger ? '🔄 AUTO' : '👆 MANUAL';
      console.log(`   ${autoTrigger} ${mapping.field_name}`);
      console.log(`      Prompt: ${mapping.prompt_template?.substring(0, 60)}...`);
    });

    if (aiMappingCount! > 10) {
      console.log(`   ... and ${aiMappingCount! - 10} more mappings`);
    }
  }

  // ============================================================================
  // 4. CHECK AI PROMPTS
  // ============================================================================
  console.log('\n📊 4. AI PROMPTS CONFIGURATION');
  console.log('───────────────────────────────────────────────────────────');

  const { data: aiPromptsConfigs, error: aiPromptsError } = await supabase
    .from('app_config')
    .select('key, value, category, is_active')
    .like('key', 'ai.prompts.%')
    .order('key');

  if (aiPromptsError) {
    console.log('❌ Error fetching AI prompts:', aiPromptsError.message);
  } else if (!aiPromptsConfigs || aiPromptsConfigs.length === 0) {
    console.log('❌ NO AI prompts found in app_config');
  } else {
    console.log(`✅ Found ${aiPromptsConfigs.length} AI prompt configurations\n`);

    aiPromptsConfigs.slice(0, 5).forEach(prompt => {
      console.log(`   📝 ${prompt.key}`);
      console.log(`      ${prompt.value?.substring(0, 80)}...`);
    });
  }

  // ============================================================================
  // 5. CHECK RLS POLICIES
  // ============================================================================
  console.log('\n📊 5. RLS POLICIES FOR APP_CONFIG');
  console.log('───────────────────────────────────────────────────────────');

  const { data: rlsData, error: rlsError } = await supabase
    .from('pg_policies')
    .select('policyname, roles, cmd')
    .eq('tablename', 'app_config');

  if (rlsError) {
    console.log('❌ Error fetching RLS policies:', rlsError.message);
  } else if (!rlsData || rlsData.length === 0) {
    console.log('⚠️  NO RLS policies found (or no access to pg_policies view)');
  } else {
    console.log(`✅ Found ${rlsData.length} RLS policies\n`);

    rlsData.forEach(policy => {
      const roles = Array.isArray(policy.roles) ? policy.roles.join(', ') : policy.roles;
      console.log(`   🔒 ${policy.policyname}`);
      console.log(`      Command: ${policy.cmd} | Roles: ${roles}`);
    });
  }

  // ============================================================================
  // 6. SUMMARY & RECOMMENDATIONS
  // ============================================================================
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('📋 SUMMARY & RECOMMENDATIONS');
  console.log('═══════════════════════════════════════════════════════════\n');

  const hasAI = aiConfigs && aiConfigs.length > 0;
  const hasOCR = ocrConfigs && ocrConfigs.length > 0;
  const hasAIMapping = aiMappingCount && aiMappingCount > 0;

  if (!hasAI) {
    console.log('❌ AI Configuration: MISSING');
    console.log('   → Need to initialize AI providers from frontend');
  } else {
    console.log('✅ AI Configuration: FOUND');
  }

  if (!hasOCR) {
    console.log('❌ OCR Configuration: MISSING');
    console.log('   → Need to initialize OCR providers from frontend');
  } else {
    console.log('✅ OCR Configuration: FOUND');
  }

  if (!hasAIMapping) {
    console.log('❌ AI Mapping: MISSING');
    console.log('   → Import flow will NOT have AI auto-mapping');
  } else {
    console.log('✅ AI Mapping: FOUND');
    console.log(`   → ${aiMappingCount} field mappings configured`);
  }

  console.log('\n═══════════════════════════════════════════════════════════');
}

comprehensiveCheck()
  .then(() => {
    console.log('\n✅ System check complete!\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ System check failed:', error);
    process.exit(1);
  });

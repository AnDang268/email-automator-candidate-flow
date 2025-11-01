/**
 * Check if old format (ai_providers_list JSON) exists
 * and needs migration to new format (individual rows)
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkFormats() {
  console.log('🔍 Checking AI Provider Configuration Formats...\n');

  // Check OLD format: ai_providers_list (JSON)
  console.log('1️⃣ Checking OLD format (ai_providers_list JSON)...');
  const { data: oldFormat, error: oldError } = await supabase
    .from('app_config')
    .select('key, value, is_active')
    .eq('key', 'ai_providers_list')
    .maybeSingle();

  if (oldError) {
    console.log('   ❌ Error:', oldError.message);
  } else if (oldFormat) {
    console.log(`   ✅ Found: ${oldFormat.key} (active: ${oldFormat.is_active})`);
    if (oldFormat.value) {
      try {
        const providers = typeof oldFormat.value === 'string'
          ? JSON.parse(oldFormat.value)
          : oldFormat.value;
        console.log(`   📊 Contains ${Array.isArray(providers) ? providers.length : 0} providers`);
        if (Array.isArray(providers)) {
          providers.forEach((p: any) => {
            console.log(`      - ${p.id || p.provider}: ${p.model}`);
          });
        }
      } catch (e) {
        console.log('   ⚠️  Could not parse JSON');
      }
    }
  } else {
    console.log('   ⚠️  Not found');
  }

  console.log('');

  // Check NEW format: ai.providers.*.* (individual rows)
  console.log('2️⃣ Checking NEW format (ai.providers.*.* individual rows)...');
  const { data: newFormat, error: newError } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, is_active')
    .like('key', 'ai.providers.%')
    .eq('is_active', true)
    .order('key');

  if (newError) {
    console.log('   ❌ Error:', newError.message);
  } else if (newFormat && newFormat.length > 0) {
    console.log(`   ✅ Found ${newFormat.length} config rows`);

    // Group by provider
    const providerMap = new Map<string, string[]>();
    newFormat.forEach(config => {
      const parts = config.key.split('.');
      if (parts.length === 4) {
        const providerId = parts[2];
        if (!providerMap.has(providerId)) {
          providerMap.set(providerId, []);
        }
        providerMap.get(providerId)!.push(parts[3]);
      }
    });

    console.log(`   📊 Providers configured:`);
    providerMap.forEach((settings, providerId) => {
      console.log(`      - ${providerId}: ${settings.length} settings (${settings.join(', ')})`);
    });
  } else {
    console.log('   ⚠️  Not found - Database needs initialization');
  }

  console.log('');

  // Check LEGACY format: ai.{provider}.* (old pattern)
  console.log('3️⃣ Checking LEGACY format (ai.gemini.*, ai.openai.*, ai.claude.*)...');
  const { data: legacyFormat, error: legacyError } = await supabase
    .from('app_config')
    .select('key, is_active')
    .or('key.like.ai.gemini.%,key.like.ai.openai.%,key.like.ai.claude.%')
    .order('key');

  if (legacyError) {
    console.log('   ❌ Error:', legacyError.message);
  } else if (legacyFormat && legacyFormat.length > 0) {
    console.log(`   ✅ Found ${legacyFormat.length} legacy config rows`);
    legacyFormat.forEach(config => {
      console.log(`      - ${config.key} (active: ${config.is_active})`);
    });
  } else {
    console.log('   ⚠️  Not found');
  }

  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📋 Summary:');
  console.log('═══════════════════════════════════════════════════════════');

  const hasOldFormat = !!oldFormat;
  const hasNewFormat = newFormat && newFormat.length > 0;
  const hasLegacyFormat = legacyFormat && legacyFormat.length > 0;

  if (!hasOldFormat && !hasNewFormat && !hasLegacyFormat) {
    console.log('❌ NO AI provider configs found in database');
    console.log('');
    console.log('📌 Action Required:');
    console.log('   Go to Settings → AI Configuration → Click "Initialize Providers"');
  } else if (hasOldFormat && oldFormat?.is_active) {
    console.log('⚠️  OLD format (JSON) is still ACTIVE');
    console.log('');
    console.log('📌 Action Required:');
    console.log('   Run migration: 20251101000000_simplify_ai_providers_config.sql');
    console.log('   This will convert JSON → individual rows');
  } else if (hasNewFormat) {
    console.log('✅ NEW format is configured correctly!');
    console.log('   App should load providers successfully');
  } else if (hasLegacyFormat) {
    console.log('⚠️  Only LEGACY format found');
    console.log('');
    console.log('📌 Action Required:');
    console.log('   Run migration to convert to new format');
  }

  console.log('═══════════════════════════════════════════════════════════');
}

checkFormats().catch(console.error);

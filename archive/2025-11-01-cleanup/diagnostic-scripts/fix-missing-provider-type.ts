/**
 * Fix missing provider_type for AI providers
 * The simpleAIProviderService expects ai.providers.{id}.provider_type
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function fixProviderType() {
  console.log('🔧 Fixing missing provider_type for AI providers...\n');

  const providers = [
    { id: 'gemini', type: 'google' },
    { id: 'openai', type: 'openai' },
    { id: 'claude', type: 'anthropic' }
  ];

  try {
    for (const provider of providers) {
      const key = `ai.providers.${provider.id}.provider_type`;

      // Check if exists
      const { data: existing } = await supabase
        .from('app_config')
        .select('key, value')
        .eq('key', key)
        .maybeSingle();

      if (existing) {
        console.log(`✅ ${key} already exists: ${existing.value}`);
        continue;
      }

      // Insert provider_type
      const { error } = await supabase
        .from('app_config')
        .insert({
          key,
          value: provider.type,
          category: 'ai',
          data_type: 'string',
          is_active: true,
          is_public: false,
          is_encrypted: false,
          description: `Provider type for ${provider.id}`
        });

      if (error) {
        console.log(`❌ Error inserting ${key}:`, error.message);
      } else {
        console.log(`✅ Created ${key} = ${provider.type}`);
      }
    }

    console.log('\n✅ Provider types fixed!');

    // Verify with ANON key
    console.log('\n🔍 Verifying with ANON key...');
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
    if (anonKey) {
      const supabaseAnon = createClient(supabaseUrl, anonKey);
      const { data, error, count } = await supabaseAnon
        .from('app_config')
        .select('key', { count: 'exact' })
        .like('key', 'ai.providers.%')
        .eq('is_active', true);

      if (error) {
        console.log('❌ ANON query error:', error.message);
      } else {
        console.log(`✅ ANON can read ${count || 0} AI provider configs`);
        if (data && data.length > 0) {
          console.log('   Sample keys:');
          data.slice(0, 5).forEach(row => console.log(`   - ${row.key}`));
        }
      }
    }

  } catch (error: any) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

fixProviderType().catch(console.error);

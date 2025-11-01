/**
 * Initialize AI Providers in app_config
 * Creates default Gemini, OpenAI, and Claude configurations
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

interface ProviderConfig {
  id: string;
  name: string;
  provider: string;
  model: string;
  enabled: boolean;
  temperature: number;
  maxTokens: number;
  priority: number;
}

const defaultProviders: ProviderConfig[] = [
  {
    id: 'gemini',
    name: 'Gemini 2.0 Flash',
    provider: 'google',
    model: 'gemini-2.0-flash-exp',
    enabled: true,
    temperature: 0.3,
    maxTokens: 2048,
    priority: 1
  },
  {
    id: 'openai',
    name: 'GPT-4o Mini',
    provider: 'openai',
    model: 'gpt-4o-mini',
    enabled: false,
    temperature: 0.7,
    maxTokens: 4096,
    priority: 2
  },
  {
    id: 'claude',
    name: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    model: 'claude-3-5-sonnet-20241022',
    enabled: false,
    temperature: 0.7,
    maxTokens: 4096,
    priority: 3
  }
];

async function initializeProviders() {
  console.log('🚀 Initializing AI Providers in app_config...\n');

  try {
    let totalCreated = 0;
    let totalSkipped = 0;
    let totalErrors = 0;

    for (const provider of defaultProviders) {
      console.log(`\n📦 Initializing ${provider.name} (${provider.id})...`);

      const configs = [
        {
          key: `ai.providers.${provider.id}.provider_type`,
          value: provider.provider,
          category: 'ai',
          data_type: 'string',
          is_active: true,
          is_public: false,
          is_encrypted: false,
          description: `Provider type for ${provider.name}`
        },
        {
          key: `ai.providers.${provider.id}.name`,
          value: provider.name,
          category: 'ai',
          data_type: 'string',
          is_active: true,
          is_public: false,
          is_encrypted: false,
          description: `Display name for ${provider.name}`
        },
        {
          key: `ai.providers.${provider.id}.model`,
          value: provider.model,
          category: 'ai',
          data_type: 'string',
          is_active: true,
          is_public: false,
          is_encrypted: false,
          description: `Model name for ${provider.name}`
        },
        {
          key: `ai.providers.${provider.id}.enabled`,
          value: provider.enabled.toString(),
          category: 'ai',
          data_type: 'boolean',
          is_active: true,
          is_public: false,
          is_encrypted: false,
          description: `Enable/disable ${provider.name}`
        },
        {
          key: `ai.providers.${provider.id}.temperature`,
          value: provider.temperature.toString(),
          category: 'ai',
          data_type: 'number',
          is_active: true,
          is_public: false,
          is_encrypted: false,
          description: `Temperature for ${provider.name}`
        },
        {
          key: `ai.providers.${provider.id}.max_tokens`,
          value: provider.maxTokens.toString(),
          category: 'ai',
          data_type: 'number',
          is_active: true,
          is_public: false,
          is_encrypted: false,
          description: `Max tokens for ${provider.name}`
        },
        {
          key: `ai.providers.${provider.id}.priority`,
          value: provider.priority.toString(),
          category: 'ai',
          data_type: 'number',
          is_active: true,
          is_public: false,
          is_encrypted: false,
          description: `Priority for ${provider.name}`
        },
        {
          key: `ai.providers.${provider.id}.api_key`,
          value: null,
          encrypted_value: null,
          category: 'ai',
          data_type: 'string',
          is_active: true,
          is_public: false,
          is_encrypted: true,
          description: `API key for ${provider.name} (must be configured by user)`
        }
      ];

      let created = 0;
      let skipped = 0;

      for (const config of configs) {
        // Check if exists
        const { data: existing } = await supabase
          .from('app_config')
          .select('key')
          .eq('key', config.key)
          .maybeSingle();

        if (existing) {
          console.log(`   ⏭️  Skipped: ${config.key} (already exists)`);
          skipped++;
          continue;
        }

        // Insert
        const { error } = await supabase
          .from('app_config')
          .insert(config as any);

        if (error) {
          console.log(`   ❌ Error: ${config.key} - ${error.message}`);
          totalErrors++;
        } else {
          console.log(`   ✅ Created: ${config.key}`);
          created++;
        }
      }

      console.log(`   Summary: ${created} created, ${skipped} skipped`);
      totalCreated += created;
      totalSkipped += skipped;
    }

    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('📊 INITIALIZATION COMPLETE');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`✅ Created: ${totalCreated} configs`);
    console.log(`⏭️  Skipped: ${totalSkipped} configs (already exist)`);
    console.log(`❌ Errors: ${totalErrors} configs`);
    console.log('');

    // Verify
    console.log('🔍 Verifying with ANON key...');
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
    if (anonKey) {
      const supabaseAnon = createClient(supabaseUrl, anonKey);

      const { data, error, count } = await supabaseAnon
        .from('app_config')
        .select('key', { count: 'exact' })
        .like('key', 'ai.providers.%')
        .eq('is_active', true);

      if (error) {
        console.log('❌ ANON verification failed:', error.message);
        console.log('   RLS policy might not be applied');
      } else {
        console.log(`✅ ANON can read ${count || 0} AI provider configs`);
        if (data && data.length > 0) {
          console.log('\n   Provider configs:');
          const providers = new Set<string>();
          data.forEach(row => {
            const providerId = row.key.split('.')[2];
            providers.add(providerId);
          });
          providers.forEach(id => {
            const providerData = defaultProviders.find(p => p.id === id);
            console.log(`   ✅ ${id}: ${providerData?.name} (${providerData?.enabled ? 'enabled' : 'disabled'})`);
          });
        }
      }
    }

    console.log('');
    console.log('🎯 Next Steps:');
    console.log('   1. Refresh browser to see AI providers');
    console.log('   2. Click "Configure" to add API keys');
    console.log('   3. Enable providers as needed');
    console.log('');

  } catch (error: any) {
    console.error('❌ Fatal error:', error.message);
    process.exit(1);
  }
}

initializeProviders().catch(console.error);

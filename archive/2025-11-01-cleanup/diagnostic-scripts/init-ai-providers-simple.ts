/**
 * Simple AI Provider Initialization
 * Inserts default AI provider configs into app_config table
 * Run with: npx tsx init-ai-providers-simple.ts
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// Load .env file
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  console.error('Required: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Default AI provider configs to insert
const DEFAULT_CONFIGS = [
  // Gemini (default enabled, but API key empty - user must configure)
  {
    key: 'ai.providers.gemini.enabled',
    value: 'true',
    encrypted_value: null,
    category: 'ai',
    data_type: 'boolean',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Enable/disable Gemini AI provider'
  },
  {
    key: 'ai.providers.gemini.api_key',
    value: '',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: true,
    description: 'API key for Gemini provider - SET VIA SYSTEM ADMIN'
  },
  {
    key: 'ai.providers.gemini.model',
    value: 'gemini-2.5-flash',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Default model for Gemini provider'
  },
  {
    key: 'ai.providers.gemini.provider_type',
    value: 'google',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Provider type for Gemini'
  },
  {
    key: 'ai.providers.gemini.temperature',
    value: '0.7',
    encrypted_value: null,
    category: 'ai',
    data_type: 'number',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Temperature setting for Gemini provider'
  },
  {
    key: 'ai.providers.gemini.max_tokens',
    value: '4096',
    encrypted_value: null,
    category: 'ai',
    data_type: 'number',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Max tokens for Gemini provider'
  },

  // OpenAI (default disabled)
  {
    key: 'ai.providers.openai.enabled',
    value: 'false',
    encrypted_value: null,
    category: 'ai',
    data_type: 'boolean',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Enable/disable OpenAI provider'
  },
  {
    key: 'ai.providers.openai.api_key',
    value: '',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: true,
    description: 'API key for OpenAI provider - SET VIA SYSTEM ADMIN'
  },
  {
    key: 'ai.providers.openai.model',
    value: 'gpt-4o-mini',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Default model for OpenAI provider'
  },
  {
    key: 'ai.providers.openai.provider_type',
    value: 'openai',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Provider type for OpenAI'
  },
  {
    key: 'ai.providers.openai.temperature',
    value: '0.7',
    encrypted_value: null,
    category: 'ai',
    data_type: 'number',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Temperature setting for OpenAI provider'
  },
  {
    key: 'ai.providers.openai.max_tokens',
    value: '4096',
    encrypted_value: null,
    category: 'ai',
    data_type: 'number',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Max tokens for OpenAI provider'
  },

  // Claude (default disabled)
  {
    key: 'ai.providers.claude.enabled',
    value: 'false',
    encrypted_value: null,
    category: 'ai',
    data_type: 'boolean',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Enable/disable Claude provider'
  },
  {
    key: 'ai.providers.claude.api_key',
    value: '',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: true,
    description: 'API key for Claude provider - SET VIA SYSTEM ADMIN'
  },
  {
    key: 'ai.providers.claude.model',
    value: 'claude-3-5-sonnet-20241022',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Default model for Claude provider'
  },
  {
    key: 'ai.providers.claude.provider_type',
    value: 'anthropic',
    encrypted_value: null,
    category: 'ai',
    data_type: 'string',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Provider type for Claude'
  },
  {
    key: 'ai.providers.claude.temperature',
    value: '0.7',
    encrypted_value: null,
    category: 'ai',
    data_type: 'number',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Temperature setting for Claude provider'
  },
  {
    key: 'ai.providers.claude.max_tokens',
    value: '4096',
    encrypted_value: null,
    category: 'ai',
    data_type: 'number',
    is_public: false,
    is_active: true,
    is_encrypted: false,
    description: 'Max tokens for Claude provider'
  }
];

async function initAIProviders() {
  console.log('🚀 Initializing AI Providers in app_config...\n');
  console.log('Supabase URL:', supabaseUrl);
  console.log('');

  try {
    // Check if configs already exist
    const { data: existing } = await supabase
      .from('app_config')
      .select('key')
      .like('key', 'ai.providers.%')
      .limit(1);

    if (existing && existing.length > 0) {
      console.log('✅ AI provider configs already exist');
      console.log('   To reinitialize, delete existing configs first');
      console.log('');

      // Show current configs
      const { data: all } = await supabase
        .from('app_config')
        .select('key, value, encrypted_value')
        .like('key', 'ai.providers.%')
        .order('key');

      if (all && all.length > 0) {
        console.log('📊 Current AI provider configs:');
        all.forEach(c => {
          const val = c.encrypted_value ? '[ENCRYPTED]' : c.value;
          console.log(`   ${c.key} = ${val}`);
        });
      }

      return;
    }

    // Insert all configs
    console.log(`📝 Inserting ${DEFAULT_CONFIGS.length} AI provider configurations...`);

    const { error } = await supabase
      .from('app_config')
      .insert(DEFAULT_CONFIGS);

    if (error) {
      console.error('❌ Error inserting configs:', error);
      throw error;
    }

    console.log('✅ Successfully initialized AI provider configs!\n');

    // Verify
    const { data: inserted } = await supabase
      .from('app_config')
      .select('key')
      .like('key', 'ai.providers.%')
      .order('key');

    if (inserted && inserted.length > 0) {
      console.log('📊 Inserted configs:');
      inserted.forEach(c => console.log(`   ✅ ${c.key}`));
      console.log('');
    }

    console.log('📌 Next Steps:');
    console.log('   1. Go to Settings → AI Configuration');
    console.log('   2. Click "Configure" on Gemini provider');
    console.log('   3. Add your Gemini API key');
    console.log('   4. Provider will be ready to use!');
    console.log('');

  } catch (error: any) {
    console.error('❌ Initialization failed:', error.message);
    process.exit(1);
  }
}

// Run initialization
initAIProviders()
  .then(() => {
    console.log('✅ Initialization complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Failed:', error);
    process.exit(1);
  });

/**
 * Initialize AI Providers in Supabase
 * Run this script to set up AI providers in app_config table
 * Usage: npx tsx scripts/initialize-ai-providers.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  console.error('   Required: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const AI_PROVIDERS = [
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'google',
    model: 'gemini-2.5-flash',
    apiKey: '',
    enabled: false,
    description: 'Google Gemini 2.5 Flash - Fast and cost-effective',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 0.075, output: 0.3, per: 1000000 }
  },
  {
    id: 'gemini-1.5-pro',
    name: 'Gemini 1.5 Pro',
    provider: 'google',
    model: 'gemini-1.5-pro',
    apiKey: '',
    enabled: false,
    description: 'Google Gemini 1.5 Pro - Advanced reasoning and analysis',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent',
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 1.25, output: 5.0, per: 1000000 }
  },
  {
    id: 'gemini-1.5-flash',
    name: 'Gemini 1.5 Flash',
    provider: 'google',
    model: 'gemini-1.5-flash',
    apiKey: '',
    enabled: false,
    description: 'Google Gemini 1.5 Flash - Balanced speed and capability',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 0.075, output: 0.3, per: 1000000 }
  },
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    provider: 'openai',
    model: 'gpt-4o',
    apiKey: '',
    enabled: false,
    description: 'OpenAI GPT-4 Omni - Most capable GPT-4 model',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    maxTokens: 4096,
    temperature: 0.7,
    pricing: { input: 2.5, output: 10.0, per: 1000000 }
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: 'openai',
    model: 'gpt-4o-mini',
    apiKey: '',
    enabled: false,
    description: 'OpenAI GPT-4o Mini - Fast and affordable',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    maxTokens: 16384,
    temperature: 0.7,
    pricing: { input: 0.15, output: 0.6, per: 1000000 }
  },
  {
    id: 'gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    provider: 'openai',
    model: 'gpt-3.5-turbo',
    apiKey: '',
    enabled: false,
    description: 'OpenAI GPT-3.5 Turbo - Cost-effective for simple tasks',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    maxTokens: 4096,
    temperature: 0.7,
    pricing: { input: 0.5, output: 1.5, per: 1000000 }
  },
  {
    id: 'claude-3-5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    model: 'claude-3-5-sonnet-20241022',
    apiKey: '',
    enabled: false,
    description: 'Anthropic Claude 3.5 Sonnet - Best for analysis and coding',
    endpoint: 'https://api.anthropic.com/v1/messages',
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 3.0, output: 15.0, per: 1000000 }
  },
  {
    id: 'claude-3-5-haiku',
    name: 'Claude 3.5 Haiku',
    provider: 'anthropic',
    model: 'claude-3-5-haiku-20241022',
    apiKey: '',
    enabled: false,
    description: 'Anthropic Claude 3.5 Haiku - Fast and affordable',
    endpoint: 'https://api.anthropic.com/v1/messages',
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 0.8, output: 4.0, per: 1000000 }
  },
  {
    id: 'claude-3-opus',
    name: 'Claude 3 Opus',
    provider: 'anthropic',
    model: 'claude-3-opus-20240229',
    apiKey: '',
    enabled: false,
    description: 'Anthropic Claude 3 Opus - Most powerful Claude model',
    endpoint: 'https://api.anthropic.com/v1/messages',
    maxTokens: 4096,
    temperature: 0.7,
    pricing: { input: 15.0, output: 75.0, per: 1000000 }
  }
];

async function initializeAIProviders() {
  console.log('🚀 Initializing AI Providers in database...\n');

  try {
    // Check if ai_providers_list already exists
    const { data: existing, error: fetchError } = await supabase
      .from('app_config')
      .select('*')
      .eq('key', 'ai_providers_list')
      .maybeSingle();

    if (fetchError) {
      console.error('❌ Error checking existing providers:', fetchError);
      throw fetchError;
    }

    if (existing) {
      console.log('✅ AI providers list already exists in database');
      console.log('📋 Current providers:', JSON.stringify(existing.value, null, 2));
      console.log('\n⚠️  To update, delete the existing record first or modify via UI\n');
      return;
    }

    // Insert new ai_providers_list
    console.log('📝 Inserting AI providers list...');
    const { error: insertError } = await supabase
      .from('app_config')
      .insert({
        key: 'ai_providers_list',
        value: AI_PROVIDERS,
        category: 'ai',
        data_type: 'json',
        description: 'AI Providers List - Multiple providers ready to use. Just add API key and enable.',
        is_public: false,
        is_encrypted: false,
        is_active: true
      });

    if (insertError) {
      console.error('❌ Error inserting providers:', insertError);
      throw insertError;
    }

    console.log('✅ Successfully initialized AI providers list!');
    console.log('📊 Inserted', AI_PROVIDERS.length, 'providers\n');

    // Show next steps
    console.log('📌 Next Steps:');
    console.log('   1. Go to Settings → AI Configuration');
    console.log('   2. Add your API key to at least one provider');
    console.log('   3. Enable that provider');
    console.log('   4. Set it as active provider');
    console.log('   5. Test CV import with AI mode\n');

  } catch (error) {
    console.error('❌ Failed to initialize AI providers:', error);
    process.exit(1);
  }
}

// Run the initialization
initializeAIProviders()
  .then(() => {
    console.log('✅ Initialization complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Initialization failed:', error);
    process.exit(1);
  });

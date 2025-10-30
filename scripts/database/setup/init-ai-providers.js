#!/usr/bin/env node

/**
 * 🚀 INITIALIZE AI PROVIDERS
 * 
 * Initialize AI providers with default configuration
 * Run: node init-ai-providers.js
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
// Try service role key first (bypasses RLS), fallback to anon key
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Required: VITE_SUPABASE_URL and (SUPABASE_SERVICE_ROLE_KEY or VITE_SUPABASE_ANON_KEY)');
  process.exit(1);
}

console.log(`🔑 Using ${process.env.SUPABASE_SERVICE_ROLE_KEY ? 'SERVICE ROLE' : 'ANON'} key\n`);

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Default AI providers configuration
const defaultProviders = [
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    provider: "google",
    model: "gemini-2.5-flash",
    apiKey: "",
    enabled: false,
    description: "Google Gemini 2.5 Flash - Fast and cost-effective",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 0.075, output: 0.3, per: 1000000 }
  },
  {
    id: "gemini-1.5-pro",
    name: "Gemini 1.5 Pro",
    provider: "google",
    model: "gemini-1.5-pro",
    apiKey: "",
    enabled: false,
    description: "Google Gemini 1.5 Pro - Advanced reasoning and analysis",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent",
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 1.25, output: 5.0, per: 1000000 }
  },
  {
    id: "gemini-1.5-flash",
    name: "Gemini 1.5 Flash",
    provider: "google",
    model: "gemini-1.5-flash",
    apiKey: "",
    enabled: false,
    description: "Google Gemini 1.5 Flash - Balanced speed and capability",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 0.075, output: 0.3, per: 1000000 }
  },
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "openai",
    model: "gpt-4o",
    apiKey: "",
    enabled: false,
    description: "OpenAI GPT-4 Omni - Most capable GPT-4 model",
    endpoint: "https://api.openai.com/v1/chat/completions",
    maxTokens: 4096,
    temperature: 0.7,
    pricing: { input: 2.5, output: 10.0, per: 1000000 }
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o Mini",
    provider: "openai",
    model: "gpt-4o-mini",
    apiKey: "",
    enabled: false,
    description: "OpenAI GPT-4o Mini - Fast and affordable",
    endpoint: "https://api.openai.com/v1/chat/completions",
    maxTokens: 16384,
    temperature: 0.7,
    pricing: { input: 0.15, output: 0.6, per: 1000000 }
  },
  {
    id: "claude-3-5-sonnet",
    name: "Claude 3.5 Sonnet",
    provider: "anthropic",
    model: "claude-3-5-sonnet-20241022",
    apiKey: "",
    enabled: false,
    description: "Anthropic Claude 3.5 Sonnet - Best for analysis and coding",
    endpoint: "https://api.anthropic.com/v1/messages",
    maxTokens: 8192,
    temperature: 0.7,
    pricing: { input: 3.0, output: 15.0, per: 1000000 }
  }
];

async function initializeAIProviders() {
  console.log('🚀 INITIALIZING AI PROVIDERS...');
  console.log('====================================');
  
  try {
    // Check if already exists
    const { data: existing } = await supabase
      .from('app_config')
      .select('key, value')
      .eq('key', 'ai_providers_list')
      .maybeSingle();

    if (existing) {
      console.log('⚠️ AI providers already configured.');
      console.log('Current configuration:');
      if (existing.value && Array.isArray(existing.value)) {
        existing.value.forEach((p, i) => {
          console.log(`  ${i+1}. ${p.name} - ${p.enabled ? '✅ Enabled' : '❌ Disabled'}`);
        });
      }
      console.log('');
      console.log('To reconfigure, delete existing entry first or update manually.');
      return;
    }

    // Insert new providers configuration
    const { error } = await supabase
      .from('app_config')
      .upsert({
        key: 'ai_providers_list',
        value: defaultProviders,
        category: 'ai',
        data_type: 'json',
        description: 'AI Providers List - Multiple providers ready to use. Just add API key and enable.',
        is_public: false,
        is_encrypted: false,
        is_active: true
      }, { onConflict: 'key' });

    if (error) {
      console.error('❌ Failed to initialize providers:', error);
      return;
    }

    console.log(`✅ Successfully initialized ${defaultProviders.length} AI providers:`);
    defaultProviders.forEach((p, i) => {
      console.log(`  ${i+1}. ${p.name} (${p.model})`);
      console.log(`     Provider: ${p.provider}`);
      console.log(`     Status: Ready for API key configuration`);
      console.log('');
    });

    console.log('🎯 NEXT STEPS:');
    console.log('1. Go to http://localhost:8082/system-admin');
    console.log('2. Find your preferred AI provider');
    console.log('3. Add API key');
    console.log('4. Enable the provider');
    console.log('5. Set as active provider');
    console.log('');
    console.log('🔑 WHERE TO GET API KEYS:');
    console.log('• Google Gemini: https://makersuite.google.com/app/apikey');
    console.log('• OpenAI: https://platform.openai.com/api-keys');  
    console.log('• Anthropic Claude: https://console.anthropic.com/');

  } catch (error) {
    console.error('❌ Initialization failed:', error);
  }
}

// Run initialization
initializeAIProviders();

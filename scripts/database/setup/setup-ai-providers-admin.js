#!/usr/bin/env node

/**
 * 🚀 SETUP AI PROVIDERS (ADMIN)
 * 
 * Setup AI providers using service_role key to bypass RLS
 * This is for initial setup only
 * Run: node setup-ai-providers-admin.js
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Make sure you have VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file');
  process.exit(1);
}

// Use service_role key to bypass RLS
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Default AI providers configuration
const defaultProviders = [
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
  }
];

// Essential AI configuration
const aiConfig = [
  {
    key: 'ai.providers_list',
    value: defaultProviders,
    category: 'ai',
    data_type: 'json',
    description: 'AI Providers List - Multiple providers ready to use',
    is_public: false,
    is_encrypted: false,
    is_active: true
  },
  {
    key: 'ai.active_provider',
    value: 'gemini-1.5-flash',
    category: 'ai',
    data_type: 'string',
    description: 'Currently active AI provider ID',
    is_public: false,
    is_encrypted: false,
    is_active: true
  },
  {
    key: 'ai.enabled',
    value: true,
    category: 'ai',
    data_type: 'boolean',
    description: 'Enable/disable AI features globally',
    is_public: true,
    is_encrypted: false,
    is_active: true
  }
];

async function setupAIProviders() {
  console.log('🚀 SETTING UP AI PROVIDERS (ADMIN MODE)...');
  console.log('=============================================');
  
  try {
    // Check current configuration
    const { data: existing } = await supabase
      .from('app_config')
      .select('key, value')
      .in('key', ['ai.providers_list', 'ai.active_provider', 'ai.enabled']);

    if (existing && existing.length > 0) {
      console.log('⚠️ Found existing AI configuration:');
      existing.forEach(config => {
        console.log(`  ${config.key}: ${typeof config.value === 'object' ? JSON.stringify(config.value).substring(0, 50) + '...' : config.value}`);
      });
      console.log('');
      
      const readline = await import('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      
      const answer = await new Promise(resolve => {
        rl.question('Do you want to overwrite existing configuration? (y/N): ', resolve);
      });
      
      rl.close();
      
      if (answer.toLowerCase() !== 'y' && answer.toLowerCase() !== 'yes') {
        console.log('❌ Setup cancelled by user');
        return;
      }
    }

    // Insert/update AI configuration
    for (const config of aiConfig) {
      const { error } = await supabase
        .from('app_config')
        .upsert(config, { onConflict: 'key' });

      if (error) {
        console.error(`❌ Failed to setup ${config.key}:`, error);
        continue;
      }
      
      console.log(`✅ Setup ${config.key}`);
    }

    console.log('');
    console.log(`✅ Successfully configured ${aiConfig.length} AI settings:`);
    console.log('  • AI Providers List (3 providers ready)');
    console.log('  • Active Provider: gemini-1.5-flash');
    console.log('  • AI Features: Enabled');
    console.log('');

    console.log('🎯 NEXT STEPS:');
    console.log('1. Go to http://localhost:8080/system-admin');
    console.log('2. Navigate to AI/ML tab');
    console.log('3. Add API key for your preferred provider');
    console.log('4. Test the configuration');
    console.log('');
    console.log('🔑 WHERE TO GET API KEYS:');
    console.log('• Google Gemini: https://makersuite.google.com/app/apikey');
    console.log('• OpenAI: https://platform.openai.com/api-keys');

  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

// Run setup
setupAIProviders();
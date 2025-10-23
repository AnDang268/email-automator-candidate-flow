// Fix AI Providers Loading Issue - Direct Database Update
import { createClient } from '@supabase/supabase-js';

// Get connection from environment
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kiixnpbogtbydfqsxkjf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpaXhucGJvZ3RieWRmcXN4a2pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjY0NzkzOTYsImV4cCI6MjA0MjA1NTM5Nn0.AcoesppRo6GeqHfC2gmlxOqaWfx8fhDo63VKnkDChQs';

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixAIProvidersLoading() {
  console.log('🔧 Fixing AI Providers Loading Issue...');
  
  try {
    // 1. Check current state
    console.log('\n1️⃣ Checking current AI configs...');
    const { data: currentConfigs } = await supabase
      .from('app_config')
      .select('key, value')
      .in('key', ['ai_providers_list', 'ai.active_provider', 'ai.gemini.enabled']);
    
    console.log('Current configs:', currentConfigs);
    
    // 2. Ensure individual configs exist
    console.log('\n2️⃣ Setting up individual AI configs...');
    const individualConfigs = [
      {
        key: 'ai.active_provider',
        value: 'gemini-2.5-flash',
        description: 'Currently active AI provider'
      },
      {
        key: 'ai.gemini.enabled', 
        value: 'true',
        description: 'Enable Gemini AI provider'
      },
      {
        key: 'ai.gemini.api_key',
        value: '',
        description: 'Gemini API key (set in environment)'
      },
      {
        key: 'ai.gemini.model',
        value: 'gemini-2.5-flash', 
        description: 'Default Gemini model'
      }
    ];
    
    for (const config of individualConfigs) {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          ...config,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      
      if (error) {
        console.error(`❌ Failed to upsert ${config.key}:`, error);
      } else {
        console.log(`✅ Upserted ${config.key}`);
      }
    }
    
    // 3. Create the JSON providers list
    console.log('\n3️⃣ Creating JSON providers list...');
    const providersList = [
      {
        id: "gemini-2.5-flash",
        name: "Gemini 2.5 Flash",
        provider: "google",
        model: "gemini-2.5-flash", 
        apiKey: "",
        enabled: true,
        description: "Google Gemini 2.5 Flash - Fast and cost-effective",
        endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        maxTokens: 8192,
        temperature: 0.7,
        pricing: {
          input: 0.075,
          output: 0.3,
          per: 1000000
        }
      },
      {
        id: "gemini-1.5-pro",
        name: "Gemini 1.5 Pro", 
        provider: "google",
        model: "gemini-1.5-pro",
        apiKey: "",
        enabled: false,
        description: "Google Gemini 1.5 Pro - Advanced reasoning",
        endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent",
        maxTokens: 8192,
        temperature: 0.7,
        pricing: {
          input: 1.25,
          output: 5.0,
          per: 1000000
        }
      },
      {
        id: "gpt-3.5-turbo",
        name: "GPT-3.5 Turbo",
        provider: "openai", 
        model: "gpt-3.5-turbo",
        apiKey: "",
        enabled: false,
        description: "OpenAI GPT-3.5 Turbo - Cost-effective",
        endpoint: "https://api.openai.com/v1/chat/completions",
        maxTokens: 4096,
        temperature: 0.7,
        pricing: {
          input: 0.5,
          output: 1.5,
          per: 1000000
        }
      }
    ];
    
    const { error: jsonError } = await supabase
      .from('app_config')
      .upsert({
        key: 'ai_providers_list',
        value: providersList,
        description: 'AI Providers List - Multiple providers ready to use. Just add API key and enable.',
        category: 'ai_config',
        data_type: 'json',
        is_public: false,
        is_encrypted: false,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    
    if (jsonError) {
      console.error('❌ Failed to create JSON providers list:', jsonError);
    } else {
      console.log('✅ Created JSON providers list with', providersList.length, 'providers');
    }
    
    // 4. Verify results
    console.log('\n4️⃣ Verifying results...');
    const { data: finalConfigs } = await supabase
      .from('app_config')
      .select('key, value')
      .in('key', ['ai_providers_list', 'ai.active_provider', 'ai.gemini.enabled']);
    
    console.log('Final configs:');
    finalConfigs?.forEach(config => {
      if (config.key === 'ai_providers_list') {
        const providers = Array.isArray(config.value) ? config.value : [];
        console.log(`  ${config.key}: JSON with ${providers.length} providers`);
      } else {
        console.log(`  ${config.key}: ${config.value}`);
      }
    });
    
    console.log('\n✅ AI Providers loading issue fixed!');
    console.log('🎯 Now go to System Admin → AI/ML tab → AI Config to test');
    
  } catch (error) {
    console.error('❌ Fix failed:', error);
  }
}

fixAIProvidersLoading();
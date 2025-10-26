/**
 * 🔧 AI Configuration Setup Script
 * 
 * Bypasses RLS policy issues by using proper database setup
 */

const { createClient } = require('@supabase/supabase-js');

// Use service_role key for admin operations (this should be in backend only)
const supabaseAdmin = createClient(
  'https://gfsokdunlgahmjdarwaf.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'SERVICE_ROLE_KEY_NOT_SET'
);

const defaultProviders = [
  {
    "id": "gemini-1.5-flash",
    "name": "Google Gemini 1.5 Flash",
    "provider": "google",
    "model": "gemini-1.5-flash-latest",
    "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent",
    "apiKey": "",
    "enabled": false,
    "temperature": 0.7,
    "maxTokens": 8192,
    "description": "Fast and efficient for most tasks"
  },
  {
    "id": "gemini-1.5-pro",
    "name": "Google Gemini 1.5 Pro", 
    "provider": "google",
    "model": "gemini-1.5-pro-latest",
    "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent",
    "apiKey": "",
    "enabled": false,
    "temperature": 0.7,
    "maxTokens": 8192,
    "description": "Most capable model for complex tasks"
  },
  {
    "id": "gpt-4o-mini",
    "name": "GPT-4O Mini",
    "provider": "openai",
    "model": "gpt-4o-mini", 
    "endpoint": "https://api.openai.com/v1/chat/completions",
    "apiKey": "",
    "enabled": false,
    "temperature": 0.7,
    "maxTokens": 4096,
    "description": "Cost-effective OpenAI model"
  }
];

async function setupAIConfiguration() {
  console.log('🚀 Setting up AI configuration...');
  
  try {
    // Check if we have admin access
    console.log('🔑 Checking database access...');
    
    // 1. Setup providers list
    console.log('📋 Setting up AI providers list...');
    const { error: providersError } = await supabaseAdmin
      .from('app_config')
      .upsert({
        key: 'ai_providers_list',
        value: JSON.stringify(defaultProviders),
        description: 'AI Providers List - Multiple providers ready to use',
        data_type: 'json',
        is_public: false,
        is_encrypted: false,
        is_active: true
      });
      
    if (providersError) {
      console.error('❌ Failed to setup providers list:', providersError.message);
      
      // If admin access fails, provide manual instructions
      console.log('\n📖 MANUAL SETUP REQUIRED:');
      console.log('1. Go to Supabase Dashboard → SQL Editor');
      console.log('2. Run the SQL script in manual-ai-setup.sql');
      console.log('3. Or temporarily disable RLS on app_config table');
      return false;
    }
    
    // 2. Setup active provider (empty initially)
    console.log('⚙️ Setting up active provider...');
    const { error: activeError } = await supabaseAdmin
      .from('app_config')
      .upsert({
        key: 'ai.active_provider',
        value: '',
        description: 'Currently active AI provider ID',
        data_type: 'string',
        is_public: false,
        is_encrypted: false,
        is_active: true
      });
      
    if (activeError) {
      console.error('❌ Failed to setup active provider:', activeError.message);
      return false;
    }
    
    // 3. Legacy compatibility
    console.log('🔄 Setting up legacy compatibility...');
    const legacyConfigs = [
      { key: 'ai.gemini.enabled', value: 'false', description: 'Enable Gemini AI processing' },
      { key: 'ai.gemini.api_key', value: '', description: 'Gemini API Key' },
      { key: 'ai.gemini.model', value: 'gemini-1.5-flash-latest', description: 'Gemini model to use' }
    ];
    
    for (const config of legacyConfigs) {
      const { error } = await supabaseAdmin
        .from('app_config')
        .upsert({
          ...config,
          data_type: config.key.includes('.enabled') ? 'boolean' : 'string',
          is_public: false,
          is_encrypted: config.key.includes('api_key'),
          is_active: true
        });
        
      if (error) {
        console.warn(`⚠️ Failed to setup ${config.key}:`, error.message);
      }
    }
    
    console.log('✅ AI configuration setup completed!');
    console.log('\n📋 Next steps:');
    console.log('1. Go to System Admin → AI/ML tab');
    console.log('2. Add your actual API keys');
    console.log('3. Enable desired providers');
    console.log('4. Set active provider');
    
    return true;
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    return false;
  }
}

// Run setup
setupAIConfiguration();
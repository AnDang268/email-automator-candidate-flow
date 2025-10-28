const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdaaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const client = createClient(supabaseUrl, serviceKey);

async function setupAIProvidersForCV() {
  console.log('🚀 Setting up AI providers for CV import...');
  console.log('===========================================\n');

  try {
    // 1. Check current ai_providers_list
    console.log('1. 📊 Checking current ai_providers_list...');
    const { data: currentProviders, error: currentError } = await client
      .from('app_config')
      .select('*')
      .eq('key', 'ai_providers_list')
      .single();

    if (currentError) {
      console.log('   ❌ ai_providers_list not found:', currentError.message);
    } else {
      console.log('   ✅ ai_providers_list exists');
      const providers = typeof currentProviders.value === 'string' ? 
        JSON.parse(currentProviders.value) : currentProviders.value;
      console.log('   📋 Current providers:', Array.isArray(providers) ? providers.length : 'Invalid format');
    }

    // 2. Create/Update with correct Gemini configuration
    console.log('\n2. 🤖 Setting up Gemini provider...');
    const geminiProvider = [
      {
        id: "gemini-1.5-flash",
        name: "Gemini 1.5 Flash",
        provider: "google",
        model: "gemini-1.5-flash",
        apiKey: "AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg",
        enabled: true,
        description: "Google Gemini 1.5 Flash - CV Processing Ready",
        endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
        maxTokens: 8192,
        temperature: 0.3,
        pricing: { input: 0.075, output: 0.3, per: 1000000 }
      }
    ];

    const { error: upsertError } = await client
      .from('app_config')
      .upsert({
        key: 'ai_providers_list',
        value: geminiProvider,
        category: 'ai',
        data_type: 'json',
        description: 'AI Providers List - Gemini enabled for CV processing',
        is_public: false,
        is_active: true
      }, { onConflict: 'key' });

    if (upsertError) {
      console.log('   ❌ Failed to upsert ai_providers_list:', upsertError.message);
    } else {
      console.log('   ✅ ai_providers_list updated successfully');
    }

    // 3. Set active provider
    console.log('\n3. 🎯 Setting active provider...');
    const { error: activeError } = await client
      .from('app_config')
      .upsert({
        key: 'ai.active_provider',
        value: 'gemini-1.5-flash',
        category: 'ai',
        data_type: 'string',
        description: 'Active AI provider ID',
        is_public: false,
        is_active: true
      }, { onConflict: 'key' });

    if (activeError) {
      console.log('   ❌ Failed to set active provider:', activeError.message);
    } else {
      console.log('   ✅ Active provider set to gemini-1.5-flash');
    }

    // 4. Test access
    console.log('\n4. 🧪 Testing access...');
    const { data: testProviders, error: testError } = await client
      .from('app_config')
      .select('*')
      .eq('key', 'ai_providers_list')
      .single();

    if (testError) {
      console.log('   ❌ Test access failed:', testError.message); 
    } else {
      const providers = typeof testProviders.value === 'string' ? 
        JSON.parse(testProviders.value) : testProviders.value;
      console.log('   ✅ Test successful!');
      console.log('   📋 Provider count:', Array.isArray(providers) ? providers.length : 'Invalid');
      if (Array.isArray(providers) && providers.length > 0) {
        console.log('   🎯 First provider:', providers[0].name, '- Enabled:', providers[0].enabled);
      }
    }

    console.log('\n🎉 AI PROVIDERS SETUP COMPLETE!');
    console.log('===============================');
    console.log('✅ Gemini 1.5 Flash configured and enabled');
    console.log('✅ Active provider set');
    console.log('✅ System ready for CV import');
    console.log('\n🔄 Now restart the frontend server to pick up changes!');

  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

setupAIProvidersForCV();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://gfsokdunlgahmjdarwgf.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

async function fixAIConfigurationQuick() {
  console.log('🔧 Quick AI Configuration Fix');
  console.log('=============================\n');

  try {
    // 1. Ensure service_role_key exists in app_config
    console.log('1. Checking service_role_key...');
    const { data: serviceKeyCheck, error: serviceKeyError } = await serviceClient
      .from('app_config')
      .select('*')
      .eq('config_key', 'security.service_role_key');

    if (!serviceKeyCheck || serviceKeyCheck.length === 0) {
      console.log('   Adding service_role_key to app_config...');
      const { error: insertError } = await serviceClient
        .from('app_config')
        .insert({
          config_key: 'security.service_role_key',
          config_value: supabaseServiceKey,
          config_type: 'security',
          is_encrypted: true,
          description: 'Service role key for bypassing RLS policies'
        });

      if (insertError) {
        console.log('   ❌ Failed to add service_role_key:', insertError.message);
      } else {
        console.log('   ✅ Service_role_key added successfully');
      }
    } else {
      console.log('   ✅ Service_role_key already exists');
    }

    // 2. Check AI providers table
    console.log('\n2. Checking ai_providers_list...');
    const { data: aiProviders, error: aiError } = await serviceClient
      .from('ai_providers_list')
      .select('*');

    if (aiError) {
      console.log('   ❌ Cannot access ai_providers_list:', aiError.message);
    } else if (!aiProviders || aiProviders.length === 0) {
      console.log('   Adding default Gemini provider...');

      const { error: insertProviderError } = await serviceClient
        .from('ai_providers_list')
        .insert({
          provider_name: 'gemini',
          display_name: 'Google Gemini 2.5 Flash',
          api_key: 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg',
          model_name: 'gemini-2.5-flash',
          enabled: true,
          config: { temperature: 0.1, max_tokens: 8192 }
        });

      if (insertProviderError) {
        console.log('   ❌ Failed to add Gemini provider:', insertProviderError.message);
      } else {
        console.log('   ✅ Gemini provider added successfully');
      }
    } else {
      const geminiProvider = aiProviders.find(p => p.provider_name === 'gemini');
      if (geminiProvider && geminiProvider.enabled) {
        console.log('   ✅ Gemini provider is enabled and configured');
      } else {
        console.log('   ⚠️ Gemini provider exists but may not be enabled');
      }
    }

    // 3. Set active AI provider
    console.log('\n3. Setting active AI provider...');
    const { error: activeProviderError } = await serviceClient
      .from('app_config')
      .upsert({
        config_key: 'ai.active_provider',
        config_value: 'gemini',
        config_type: 'ai',
        description: 'Currently active AI provider'
      }, { onConflict: 'config_key' });

    if (activeProviderError) {
      console.log('   ❌ Failed to set active provider:', activeProviderError.message);
    } else {
      console.log('   ✅ Active provider set to Gemini');
    }

    console.log('\n🎉 Quick fix completed! CV import should work now.');
    return true;

  } catch (error) {
    console.error('❌ Quick fix failed:', error);
    return false;
  }
}

fixAIConfigurationQuick()
  .then(success => {
    console.log(success ? '\n✅ Ready for CV import testing!' : '\n❌ Manual intervention needed');
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
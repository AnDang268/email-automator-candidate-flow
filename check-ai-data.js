import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://jrmlwfblsznttrgfujtc.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpybWx3ZmJsc3pudHRyZ2Z1anRjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjcwOTU3NjgsImV4cCI6MjA0MjY3MTc2OH0.hJI_r6KlGKzIrD9-qF5yjTUTJrD7gHY7ogWk2O02qJc';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAIData() {
  console.log('🔍 Checking AI providers data...\n');

  try {
    // 1. Count total AI configs
    const { count: totalConfigs, error: countError } = await supabase
      .from('app_config')
      .select('*', { count: 'exact', head: true })
      .like('key', 'ai%');

    if (countError) {
      console.error('❌ Error counting configs:', countError);
    } else {
      console.log(`📊 Total AI-related configs: ${totalConfigs || 0}`);
    }

    // 2. Get ai_providers_list
    const { data: providersList, error: providersError } = await supabase
      .from('app_config')
      .select('key, value, is_public, category')
      .eq('key', 'ai_providers_list')
      .maybeSingle();

    console.log('\n🔍 AI Providers List Config:');
    if (providersError) {
      console.error('❌ Error:', providersError);
    } else if (!providersList) {
      console.log('❌ No ai_providers_list found');
    } else {
      console.log('✅ Found ai_providers_list:');
      console.log('  Key:', providersList.key);
      console.log('  Value type:', typeof providersList.value);
      console.log('  Is array:', Array.isArray(providersList.value));
      console.log('  Is public:', providersList.is_public);
      console.log('  Category:', providersList.category);
      
      if (typeof providersList.value === 'string') {
        try {
          const parsed = JSON.parse(providersList.value);
          console.log('  Parsed length:', Array.isArray(parsed) ? parsed.length : 'Not array');
          console.log('  Parsed content:', JSON.stringify(parsed, null, 2));
        } catch (e) {
          console.log('  Parse error:', e.message);
        }
      } else {
        console.log('  Value:', JSON.stringify(providersList.value, null, 2));
      }
    }

    // 3. Get active provider
    const { data: activeProvider, error: activeError } = await supabase
      .from('app_config')
      .select('key, value')
      .eq('key', 'ai.active_provider')
      .maybeSingle();

    console.log('\n🎯 Active Provider Config:');
    if (activeError) {
      console.error('❌ Error:', activeError);
    } else if (!activeProvider) {
      console.log('❌ No ai.active_provider found');
    } else {
      console.log('✅ Found active provider:', activeProvider.value);
    }

    // 4. Get all AI configs
    const { data: allAIConfigs, error: allError } = await supabase
      .from('app_config')
      .select('key, value, is_public, category')
      .like('key', 'ai%')
      .order('key');

    console.log('\n📋 All AI Configs:');
    if (allError) {
      console.error('❌ Error:', allError);
    } else {
      console.log(`✅ Found ${allAIConfigs?.length || 0} AI configs:`);
      allAIConfigs?.forEach(config => {
        console.log(`  ${config.key} = ${typeof config.value === 'object' ? JSON.stringify(config.value) : config.value}`);
      });
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

checkAIData().then(() => {
  console.log('\n✅ Check completed');
  process.exit(0);
}).catch(error => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});
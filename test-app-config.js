import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

async function checkAppConfig() {
  console.log('🔍 Checking app_config table structure and AI configs...\n');

  try {
    // 1. Check existing AI configs
    const { data: aiConfigs, error } = await supabase
      .from('app_config')
      .select('key, value, description, created_at')
      .like('key', 'ai%')
      .order('key');

    if (error) {
      console.error('❌ Error fetching AI configs:', error);
      return;
    }

    console.log('📋 Current AI configurations:');
    if (aiConfigs && aiConfigs.length > 0) {
      aiConfigs.forEach(config => {
        console.log(`  ${config.key}: ${config.value}`);
        if (config.description) {
          console.log(`    📝 ${config.description}`);
        }
      });
    } else {
      console.log('  ⚠️ No AI configurations found');
    }

    // 2. Check what configs are missing for basic AI setup
    const requiredConfigs = [
      'ai.active_provider',
      'ai.gemini.enabled',
      'ai.gemini.api_key',
      'ai.gemini.model'
    ];

    const existingKeys = aiConfigs?.map(c => c.key) || [];
    const missingKeys = requiredConfigs.filter(key => !existingKeys.includes(key));

    console.log('\n🔧 Configuration Status:');
    console.log(`✅ Existing: ${existingKeys.length} configs`);
    console.log(`❌ Missing: ${missingKeys.length} configs`);
    
    if (missingKeys.length > 0) {
      console.log('\n📝 Missing configurations:');
      missingKeys.forEach(key => {
        console.log(`  - ${key}`);
      });
    }

    // 3. Test if we can insert a config
    console.log('\n🧪 Testing app_config insert...');
    const testKey = 'ai.test.config';
    
    // Remove test config if exists
    await supabase.from('app_config').delete().eq('key', testKey);
    
    // Insert test config
    const { data: insertData, error: insertError } = await supabase
      .from('app_config')
      .insert({
        key: testKey,
        value: 'test_value',
        description: 'Test configuration entry'
      })
      .select();

    if (insertError) {
      console.error('❌ Insert test failed:', insertError);
    } else {
      console.log('✅ Insert test successful');
      
      // Clean up test config
      await supabase.from('app_config').delete().eq('key', testKey);
      console.log('🧹 Test config cleaned up');
    }

    console.log('\n✅ App config check completed!');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

checkAppConfig();
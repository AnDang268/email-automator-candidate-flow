import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

// Use anon key first to check what we can access
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkAppConfigPermissions() {
  console.log('🔐 Checking app_config RLS policies and permissions...\n');

  try {
    // 1. Test SELECT permission
    console.log('1️⃣ Testing SELECT permission...');
    const { data: selectData, error: selectError } = await supabase
      .from('app_config')
      .select('key, value')
      .limit(5);

    if (selectError) {
      console.error('❌ SELECT failed:', selectError.message);
    } else {
      console.log(`✅ SELECT works - Found ${selectData.length} records`);
    }

    // 2. Test INSERT permission 
    console.log('\n2️⃣ Testing INSERT permission...');
    const testConfig = {
      key: 'test.permission.check',
      value: 'test_value',
      description: 'Permission test config'
    };

    const { data: insertData, error: insertError } = await supabase
      .from('app_config')
      .insert(testConfig)
      .select();

    if (insertError) {
      console.error('❌ INSERT failed:', insertError.message);
      console.log('💡 This is expected - need admin permissions for INSERT');
    } else {
      console.log('✅ INSERT works');
      
      // Clean up
      await supabase.from('app_config').delete().eq('key', testConfig.key);
    }

    // 3. Check what configs exist
    console.log('\n3️⃣ Checking existing configs...');
    const { data: allConfigs, error: allError } = await supabase
      .from('app_config')
      .select('key, value, description')
      .order('key');

    if (allError) {
      console.error('❌ Failed to fetch configs:', allError.message);
    } else {
      console.log(`📋 Total configs: ${allConfigs.length}`);
      
      // Group by prefix
      const grouped = {};
      allConfigs.forEach(config => {
        const prefix = config.key.split('.')[0];
        if (!grouped[prefix]) grouped[prefix] = 0;
        grouped[prefix]++;
      });

      console.log('📊 Config groups:');
      Object.entries(grouped).forEach(([prefix, count]) => {
        console.log(`  ${prefix}: ${count} configs`);
      });

      // Check AI configs specifically
      const aiConfigs = allConfigs.filter(c => c.key.startsWith('ai'));
      if (aiConfigs.length > 0) {
        console.log('\n🤖 AI configurations found:');
        aiConfigs.forEach(config => {
          console.log(`  ${config.key}: ${config.value}`);
        });
      } else {
        console.log('\n⚠️ No AI configurations found');
      }
    }

    // 4. Suggest initialization approach
    console.log('\n💡 Recommendations:');
    if (selectData && selectData.length > 0) {
      console.log('✅ app_config table exists and is readable');
    }
    
    if (insertError) {
      console.log('⚠️ Need admin/service role for inserting AI configs');
      console.log('📝 Options:');
      console.log('  1. Use Supabase dashboard to insert manually');
      console.log('  2. Create migration script');
      console.log('  3. Add SUPABASE_SERVICE_ROLE_KEY to .env');
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

checkAppConfigPermissions();
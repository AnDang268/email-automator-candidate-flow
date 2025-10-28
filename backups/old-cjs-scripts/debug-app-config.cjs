const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const client = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function debugAppConfig() {
  console.log('🔍 DEBUGGING APP_CONFIG TABLE CONNECTION');
  console.log('=======================================\n');

  try {
    // 1. Check app_config table schema
    console.log('1. 📊 Checking app_config table schema...');
    const { data: columns, error: schemaError } = await client
      .rpc('sql', { 
        query: `
          SELECT column_name, data_type, is_nullable, column_default 
          FROM information_schema.columns 
          WHERE table_name = 'app_config' 
          ORDER BY ordinal_position;
        `
      });

    if (schemaError) {
      console.log('   ❌ Schema check failed:', schemaError.message);
      
      // Try alternative approach
      const { data: appConfigData, error: directError } = await client
        .from('app_config')
        .select('*')
        .limit(1);

      if (directError) {
        console.log('   ❌ Direct access failed:', directError.message);
        
        // Check if it's an RLS issue
        if (directError.message.includes('policy')) {
          console.log('   🔒 RLS POLICY ISSUE DETECTED!');
          console.log('   Need to disable RLS or add proper policies');
        }
      } else {
        console.log('   ✅ Direct access works, checking first record...');
        console.log('   📋 Sample data:', JSON.stringify(appConfigData, null, 2));
      }
    } else {
      console.log('   ✅ Schema found:');
      columns?.forEach(col => {
        console.log(`     - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
      });
    }

    // 2. Check RLS policies
    console.log('\n2. 🔒 Checking RLS policies...');
    const { data: policies, error: policyError } = await client
      .rpc('sql', {
        query: `
          SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
          FROM pg_policies 
          WHERE tablename = 'app_config';
        `
      });

    if (policyError) {
      console.log('   ❌ Policy check failed:', policyError.message);
    } else {
      console.log('   📋 RLS Policies:', policies?.length || 0);
      policies?.forEach(policy => {
        console.log(`     - ${policy.policyname}: ${policy.cmd} for ${policy.roles}`);
      });
    }

    // 3. Test with different access patterns
    console.log('\n3. 🧪 Testing different access patterns...');
    
    // Test with service role
    console.log('   Testing service_role access...');
    const { data: serviceData, error: serviceError } = await client
      .from('app_config')
      .select('*')
      .limit(3);

    if (serviceError) {
      console.log('   ❌ Service role failed:', serviceError.message);
    } else {
      console.log('   ✅ Service role success:', serviceData?.length, 'records');
      if (serviceData && serviceData.length > 0) {
        console.log('   📋 Sample keys:', serviceData.map(d => d.key).join(', '));
      }
    }

    // Test anonymous access
    const anonClient = createClient(supabaseUrl, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw');
    
    console.log('   Testing anonymous access...');
    const { data: anonData, error: anonError } = await anonClient
      .from('app_config')
      .select('*')
      .limit(1);

    if (anonError) {
      console.log('   ❌ Anonymous failed:', anonError.message);
      if (anonError.message.includes('policy') || anonError.code === '42501') {
        console.log('   🔒 RLS blocking anonymous access - this is expected');
      }
    } else {
      console.log('   ✅ Anonymous success:', anonData?.length, 'records');
    }

    // 4. Check specific AI config
    console.log('\n4. 🤖 Looking for AI configuration...');
    const { data: aiConfig, error: aiError } = await client
      .from('app_config')
      .select('*')
      .or('key.like.*ai*');

    if (aiError) {
      console.log('   ❌ AI config search failed:', aiError.message);
    } else {
      console.log('   📋 AI-related configs found:', aiConfig?.length || 0);
      aiConfig?.forEach(config => {
        const key = config.key;
        const value = config.value;
        console.log(`     - ${key}: ${typeof value} (${Array.isArray(value) ? 'array' : typeof value})`);
      });
    }

    console.log('\n🎯 DIAGNOSIS COMPLETE!');
    console.log('======================');

  } catch (error) {
    console.error('❌ Debug script failed:', error);
  }
}

debugAppConfig();
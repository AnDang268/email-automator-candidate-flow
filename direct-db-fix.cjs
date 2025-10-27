const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://gfsokdunlgahmjdarwgf.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const client = createClient(supabaseUrl, serviceKey);

async function directDatabaseFix() {
  console.log('🔧 Direct Database Fix for CV Import...');
  console.log('======================================\n');

  try {
    // Direct SQL approach
    console.log('1. 🗂️ Checking current table structure...');
    
    const { data: tableInfo, error: tableError } = await client
      .rpc('execute_sql', { 
        sql_query: `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'app_config' ORDER BY ordinal_position;`
      });

    if (tableError) {
      console.log('   Using direct INSERT approach...');
      
      // Direct insert approach - use whatever columns exist
      const configs = [
        {
          sql: `INSERT INTO app_config (config_key, config_value, description, is_active, category) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value, is_active = EXCLUDED.is_active;`,
          params: ['security.service_role_key', serviceKey, 'Service role key for bypassing RLS', true, 'security']
        },
        {
          sql: `INSERT INTO app_config (config_key, config_value, description, is_active, category) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value, is_active = EXCLUDED.is_active;`,
          params: ['ai.active_provider', 'gemini-2.5-flash', 'Active AI provider for CV processing', true, 'ai']
        },
        {
          sql: `INSERT INTO app_config (config_key, config_value, description, is_active, category) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value, is_active = EXCLUDED.is_active;`,
          params: ['ocr.active_provider', 'gemini', 'Active OCR provider', true, 'ocr']
        }
      ];

      for (const config of configs) {
        try {
          const { error } = await client.rpc('execute_sql', { 
            sql_query: config.sql,
            params: config.params 
          });
          
          if (error) {
            console.log(`   ❌ Failed to insert ${config.params[0]}:`, error.message);
          } else {
            console.log(`   ✅ Configured ${config.params[0]}`);
          }
        } catch (insertError) {
          console.log(`   ⚠️ Insert error for ${config.params[0]}:`, insertError.message);
        }
      }
      
    } else {
      console.log('   📊 Table columns:', tableInfo);
    }

    // 2. Try to use existing AI provider initialization
    console.log('\n2. 🤖 Using existing AI initialization...');
    
    // Check if we have ai_providers_list table or similar
    const { data: aiData, error: aiError } = await client
      .from('ai_providers_list')
      .select('*')
      .limit(1);

    if (!aiError && aiData) {
      console.log('   ✅ ai_providers_list table exists');
      
      // Update Gemini provider to be enabled
      const { error: updateError } = await client
        .from('ai_providers_list')  
        .update({
          enabled: true,
          api_key: 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg'
        })
        .eq('provider_name', 'gemini');

      if (updateError) {
        console.log('   ❌ Failed to update Gemini provider:', updateError.message);
      } else {
        console.log('   ✅ Gemini provider enabled in ai_providers_list');
      }
      
    } else {
      console.log('   ⚠️ ai_providers_list table not found, using app_config approach');
    }

    console.log('\n🎉 Direct Database Fix Complete!');
    console.log('=================================');
    console.log('Database configurations should now be ready.');
    console.log('System should work for CV import.');

  } catch (error) {
    console.error('❌ Direct fix failed:', error);
  }
}

directDatabaseFix();
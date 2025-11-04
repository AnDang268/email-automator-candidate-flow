// Check ai_mapping_config table data
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

async function checkAIMappingConfig() {
  console.log('🔍 Checking ai_mapping_config table...\n');

  // First check if table exists and has any rows
  const { data: allConfigs, error: allError } = await supabase
    .from('ai_mapping_config')
    .select('*');

  if (allError) {
    console.error('❌ Error fetching configs:', allError);
    return;
  }

  console.log(`📋 Total configs in table: ${allConfigs?.length || 0}\n`);

  if (!allConfigs || allConfigs.length === 0) {
    console.log('⚠️  No configs found! Need to run migration INSERT statement.\n');
    return;
  }

  // Show all configs
  for (const config of allConfigs) {
    console.log(`Config: ${config.config_name}`);
    console.log(`  Enabled: ${config.enabled}`);
    console.log(`  Created: ${config.created_at}`);
    console.log('');
  }

  // Get enabled config
  const { data, error } = await supabase
    .from('ai_mapping_config')
    .select('*')
    .eq('enabled', true)
    .maybeSingle();

  if (error) {
    console.error('❌ Error fetching enabled config:', error);
    return;
  }

  if (!data) {
    console.log('⚠️  No enabled config found!');
    return;
  }

  console.log('✅ Active config found:');
  console.log('   Config Name:', data.config_name);
  console.log('   Enabled:', data.enabled);
  console.log('   Description:', data.description || 'N/A');

  console.log('\n📊 Field Mappings:');
  if (data.field_mappings) {
    const fieldMappings = data.field_mappings as any;

    if (fieldMappings.candidates) {
      console.log('   ✅ candidates:', Object.keys(fieldMappings.candidates).length, 'fields');
      console.log('      Fields:', Object.keys(fieldMappings.candidates).join(', '));
    } else {
      console.log('   ❌ candidates: NOT FOUND');
    }

    if (fieldMappings.candidate_profiles) {
      console.log('   ✅ candidate_profiles:', Object.keys(fieldMappings.candidate_profiles).length, 'fields');
      console.log('      Fields:', Object.keys(fieldMappings.candidate_profiles).join(', '));
    } else {
      console.log('   ❌ candidate_profiles: NOT FOUND');
    }
  } else {
    console.log('   ❌ field_mappings: NULL or undefined!');
  }

  console.log('\n📝 Full config object:');
  console.log(JSON.stringify(data, null, 2));
}

checkAIMappingConfig().catch(console.error);

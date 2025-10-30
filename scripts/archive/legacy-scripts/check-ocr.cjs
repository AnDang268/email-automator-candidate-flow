/**
 * OCR Verification Script - Check if migration worked
 */
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkOCRTables() {
  console.log('🔍 Checking OCR tables...\n');
  
  try {
    // Check providers
    const { data: providers, error: providerError } = await supabase
      .from('ocr_provider_configs')
      .select('provider_id, display_name, enabled')
      .order('priority');
    
    if (providerError) {
      console.log('❌ OCR tables not found. Please run the SQL migration first.');
      console.log('📝 Steps:');
      console.log('1. Go to Supabase Dashboard > SQL Editor');
      console.log('2. Copy and paste content from: ocr-migration-final.sql');
      console.log('3. Click Run');
      return;
    }
    
    console.log('✅ OCR Provider Configs:', providers?.length || 0);
    providers?.forEach(p => {
      console.log(`  - ${p.display_name} (${p.provider_id}): ${p.enabled ? 'enabled' : 'disabled'}`);
    });
    
    // Check instances
    const { data: instances } = await supabase
      .from('ocr_instance_configs')
      .select('instance_name, enabled, is_default')
      .order('priority');
    
    console.log('✅ OCR Instance Configs:', instances?.length || 0);
    instances?.forEach(i => {
      const status = i.enabled ? 'enabled' : 'disabled';
      const defaultFlag = i.is_default ? ' (default)' : '';
      console.log(`  - ${i.instance_name}: ${status}${defaultFlag}`);
    });
    
    console.log('\n🎉 OCR system ready!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkOCRTables();
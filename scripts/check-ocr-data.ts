/**
 * Check OCR data to understand what's being displayed vs deleted
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkData() {
  console.log('🔍 Checking OCR Data\n');

  // Check providers
  const { data: providers, error: pError } = await supabase
    .from('ocr_provider_configs')
    .select('*')
    .order('priority');

  console.log('📊 OCR Provider Configs (ocr_provider_configs):');
  console.log(`   Total: ${providers?.length || 0}`);
  if (providers) {
    providers.forEach(p => {
      console.log(`   - ${p.provider_name} (${p.provider_id})`);
      console.log(`     ID: ${p.id}`);
      console.log(`     Enabled: ${p.enabled}, Default: ${p.is_default}`);
    });
  }
  if (pError) console.error('   Error:', pError);
  console.log('');

  // Check instances
  const { data: instances, error: iError } = await supabase
    .from('ocr_instance_configs')
    .select(`
      *,
      ocr_provider_configs!provider_config_id(*)
    `)
    .order('created_at');

  console.log('📊 OCR Instance Configs (ocr_instance_configs):');
  console.log(`   Total: ${instances?.length || 0}`);
  if (instances) {
    instances.forEach(i => {
      console.log(`   - ${i.instance_name}`);
      console.log(`     ID: ${i.id}`);
      console.log(`     Provider Config ID: ${i.provider_config_id}`);
      console.log(`     Enabled: ${i.enabled}, Default: ${i.is_default}`);
      if (i.ocr_provider_configs) {
        console.log(`     Provider: ${i.ocr_provider_configs.provider_name}`);
      }
    });
  }
  if (iError) console.error('   Error:', iError);
  console.log('');

  // Analysis
  console.log('🎯 Analysis:');
  console.log(`   - Provider Configs: ${providers?.length || 0} (base provider definitions)`);
  console.log(`   - Instance Configs: ${instances?.length || 0} (user-configured instances)`);
  console.log('');
  console.log('💡 Understanding:');
  console.log('   - Provider Configs = Available OCR providers (Tesseract, ComPDF, etc.)');
  console.log('   - Instance Configs = User instances with API keys/credentials');
  console.log('   - UI should show INSTANCES, not PROVIDERS');
  console.log('   - Delete should remove from ocr_instance_configs');
}

checkData();

/**
 * Check AI Providers Table
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAIProviders() {
  console.log('🔍 Checking AI Providers Table\n');

  // Check if ai_providers table exists by querying it
  const { data: providers, error } = await supabase
    .from('ai_providers')
    .select('*')
    .order('priority');

  if (error) {
    console.log('❌ Error querying ai_providers table:');
    console.log('   ', error.message);
    console.log('\n⚠️  Table may not exist or RLS is blocking access');
    return;
  }

  console.log(`📊 AI Providers Table:`);
  console.log(`   Total: ${providers?.length || 0}\n`);

  if (!providers || providers.length === 0) {
    console.log('⚠️  NO AI PROVIDERS FOUND');
    console.log('\n💡 Need to seed default providers');
    return;
  }

  providers.forEach((p, i) => {
    console.log(`${i + 1}. ${p.name} (${p.id})`);
    console.log(`   Provider Type: ${p.provider_type}`);
    console.log(`   Model: ${p.model}`);
    console.log(`   Enabled: ${p.enabled}`);
    console.log(`   Active: ${p.is_active}`);
    console.log(`   Has API Key: ${!!p.api_key}`);
    console.log(`   Priority: ${p.priority}`);
    console.log('');
  });

  // Check active provider
  const activeProvider = providers.find(p => p.is_active);
  if (activeProvider) {
    console.log(`✅ Active Provider: ${activeProvider.name} (${activeProvider.id})`);
  } else {
    console.log('⚠️  NO ACTIVE PROVIDER SET');
  }
}

checkAIProviders();

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function checkMappingCompleteness() {
  // 1. Check ai_extraction_prompts
  const { data: prompts, count: promptCount } = await supabase
    .from('ai_extraction_prompts')
    .select('field_name, target_table', { count: 'exact' });

  console.log('📊 AI EXTRACTION PROMPTS:');
  console.log('Total prompts:', promptCount);

  const candidatePrompts = prompts?.filter(p => p.target_table === 'candidates') || [];
  const profilePrompts = prompts?.filter(p => p.target_table === 'candidate_profiles') || [];

  console.log('Target candidates:', candidatePrompts.length);
  console.log('Target candidate_profiles:', profilePrompts.length);

  // 2. Check candidate_profiles actual columns
  const { data: profileSample } = await supabase
    .from('candidate_profiles')
    .select('*')
    .limit(1)
    .single();

  const profileColumns = profileSample ? Object.keys(profileSample) : [];
  console.log('\n📋 CANDIDATE_PROFILES TABLE:');
  console.log('Total columns:', profileColumns.length);

  // 3. Check ai_mapping_config structure
  const { data: config } = await supabase
    .from('ai_mapping_config')
    .select('*')
    .limit(1)
    .single();

  console.log('\n🔧 AI_MAPPING_CONFIG:');
  console.log('Has field_mappings:', 'field_mappings' in (config || {}));
  console.log('Total columns:', config ? Object.keys(config).length : 0);

  // 4. Compare prompts vs actual columns
  console.log('\n📝 CANDIDATE_PROFILES PROMPTS:');
  console.log(profilePrompts.map(p => p.field_name).sort().join(', '));

  // 5. Find missing prompts
  const promptFields = new Set(profilePrompts.map(p => p.field_name));
  const missingPrompts = profileColumns.filter(col =>
    !promptFields.has(col) &&
    !['id', 'candidate_id', 'created_at', 'updated_at', 'raw_text', 'data_classification', 'access_log'].includes(col)
  );

  console.log('\n⚠️ COLUMNS WITHOUT PROMPTS (' + missingPrompts.length + '):');
  console.log(missingPrompts.sort().join(', '));

  // 6. Check if field_mappings column exists
  console.log('\n🔍 SCHEMA CHECK:');
  console.log('ai_mapping_config needs field_mappings column:', !('field_mappings' in (config || {})));
}

checkMappingCompleteness().catch(console.error);

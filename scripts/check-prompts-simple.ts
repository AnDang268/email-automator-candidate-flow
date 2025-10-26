import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://gfsokdunlgahmjdarwaf.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw'
);

async function checkPrompts() {
  console.log('🔍 Checking AI extraction prompts...\n');

  const { data, error } = await supabase
    .from('ai_extraction_prompts')
    .select('priority, field_name, display_name, is_required')
    .order('priority');

  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }

  console.log(`📋 Found ${data?.length || 0} prompts:\n`);

  data?.forEach(p => {
    const status = p.is_required ? '✅ REQUIRED' : '⭕ Optional';
    console.log(`${p.priority}. ${p.field_name.padEnd(20)} - ${p.display_name.padEnd(25)} ${status}`);
  });

  console.log('\n' + '='.repeat(70));

  if (data?.length === 13) {
    console.log('✅ SUCCESS: All 13 prompts are present!');
  } else {
    console.log(`⚠️  WARNING: Expected 13 prompts, got ${data?.length}`);

    const expected = ['full_name', 'email', 'phone', 'date_of_birth', 'address',
                     'experience_years', 'education', 'salary_expectation', 'location',
                     'skills', 'career_objectives', 'linkedin_url'];

    const existing = data?.map(p => p.field_name) || [];
    const missing = expected.filter(field => !existing.includes(field));

    if (missing.length > 0) {
      console.log(`\n❌ Missing fields: ${missing.join(', ')}`);
    }
  }
}

checkPrompts();

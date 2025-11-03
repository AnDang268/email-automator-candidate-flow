/**
 * Check Interview Invitation Template for duplicate company name
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTemplate() {
  console.log('🔍 Checking TEMPLATE_INTERVIEW_INVITATION for duplicate company name...\n');

  const { data, error } = await supabase
    .from('email_templates')
    .select('*')
    .eq('template_code', 'TEMPLATE_INTERVIEW_INVITATION')
    .single();

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  if (!data) {
    console.log('❌ Template not found');
    return;
  }

  console.log('📋 Template Code:', data.template_code);
  console.log('📧 Subject:', data.subject_template);
  console.log('📄 Body Length:', data.body_template?.length || 0);
  console.log('\n📝 Body Content:\n');
  console.log('─'.repeat(80));
  console.log(data.body_template);
  console.log('─'.repeat(80));

  // Count occurrences of company name
  const companyName = 'CÔNG TY TNHH KIÊN THÀNH TÍN';
  const body = data.body_template || '';
  const matches = body.match(new RegExp(companyName, 'gi'));
  const count = matches ? matches.length : 0;

  console.log(`\n🔢 Company name "${companyName}" appears ${count} time(s)`);

  if (count > 1) {
    console.log('\n⚠️  WARNING: Company name appears more than once!');
    console.log('Expected: 1 occurrence (in signature)');
    console.log('Actual:', count, 'occurrences');
  } else {
    console.log('\n✅ OK: Company name appears only once');
  }
}

checkTemplate().catch(console.error);

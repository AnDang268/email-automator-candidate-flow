/**
 * Show the FULL TEMPLATE_INTERVIEW_INVITATION template
 * to understand the complete structure
 */

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

async function showFullTemplate() {
  const { data } = await supabase
    .from('email_templates')
    .select('template_code, body_template')
    .eq('template_code', 'TEMPLATE_INTERVIEW_INVITATION')
    .single();

  if (!data) {
    console.log('❌ Template not found');
    return;
  }

  console.log('📧 TEMPLATE_INTERVIEW_INVITATION');
  console.log('═'.repeat(100));
  console.log('\n');

  const body = data.body_template || '';

  // Show with line numbers
  const lines = body.split('\n');
  lines.forEach((line, index) => {
    const lineNum = (index + 1).toString().padStart(3, ' ');
    console.log(`${lineNum} | ${line}`);
  });

  console.log('\n');
  console.log('═'.repeat(100));
  console.log(`Total lines: ${lines.length}`);
  console.log(`Total characters: ${body.length}`);

  // Count {{companyName}}
  const count = (body.match(/\{\{companyName\}\}/g) || []).length;
  console.log(`{{companyName}} occurrences: ${count}`);

  // Show all positions
  console.log('\n📍 Positions of {{companyName}}:');
  let index = 0;
  let position = 1;
  while ((index = body.indexOf('{{companyName}}', index)) !== -1) {
    const lineNum = body.substring(0, index).split('\n').length;
    const before = body.substring(Math.max(0, index - 50), index);
    const after = body.substring(index + 15, Math.min(body.length, index + 50));
    console.log(`\n${position}. Line ${lineNum}, Position ${index}:`);
    console.log(`   ...${before}{{companyName}}${after}...`);
    index += 15;
    position++;
  }
}

showFullTemplate().catch(console.error);

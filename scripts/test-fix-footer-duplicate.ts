/**
 * Test: Check if {{companyName}} appears TWICE at the end (footer duplicate)
 */

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

async function checkFooterDuplicate() {
  console.log('🔍 Checking for {{companyName}} appearing TWICE at the end\n');

  const { data: templates } = await supabase
    .from('email_templates')
    .select('template_code, body_template')
    .eq('is_active', true)
    .ilike('body_template', '%{{companyName}}%')
    .order('template_code');

  if (!templates) return;

  for (const template of templates) {
    const body = template.body_template || '';

    // Get last 300 characters to check the ending
    const ending = body.slice(-300);

    // Count {{companyName}} in the ending
    const matches = ending.match(/\{\{companyName\}\}/g);
    const count = matches ? matches.length : 0;

    if (count > 1) {
      console.log(`⚠️  ${template.template_code}`);
      console.log(`   Found ${count} {{companyName}} in last 300 chars\n`);
      console.log('   Last 250 characters:');
      console.log('   ' + '─'.repeat(70));
      console.log('   ' + ending.replace(/\n/g, '\n   '));
      console.log('   ' + '─'.repeat(70));
      console.log();

      // Find positions of last 2 occurrences
      const positions: number[] = [];
      let index = 0;
      while ((index = body.indexOf('{{companyName}}', index)) !== -1) {
        positions.push(index);
        index += 15;
      }

      if (positions.length >= 2) {
        const lastTwo = positions.slice(-2);
        const distance = lastTwo[1] - lastTwo[0];
        console.log(`   📏 Distance between last 2 occurrences: ${distance} characters`);

        // Show text between them
        const between = body.substring(lastTwo[0] + 15, lastTwo[1]);
        console.log(`   📝 Text between them:`);
        console.log(`   "${between}"`);
        console.log();
      }
    }
  }
}

checkFooterDuplicate().catch(console.error);

/**
 * Check what text appears AFTER the last {{companyName}} occurrence
 * This helps identify if there's a footer/contact section with company info
 */

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

async function checkAfterLastCompanyName() {
  console.log('🔍 Checking text AFTER last {{companyName}} occurrence\n');

  const { data: templates } = await supabase
    .from('email_templates')
    .select('template_code, body_template')
    .eq('is_active', true)
    .ilike('body_template', '%{{companyName}}%')
    .order('template_code');

  if (!templates) return;

  for (const template of templates) {
    const body = template.body_template || '';

    // Find last occurrence of {{companyName}}
    const lastIndex = body.lastIndexOf('{{companyName}}');

    if (lastIndex === -1) continue;

    // Get text after last {{companyName}}
    const afterText = body.substring(lastIndex + 15); // 15 = length of '{{companyName}}'

    console.log(`📧 ${template.template_code}`);
    console.log('─'.repeat(80));

    if (afterText.trim().length === 0) {
      console.log('✅ Nothing after last {{companyName}} (template ends cleanly)');
    } else {
      console.log(`📝 Text after last {{companyName}} (${afterText.length} chars):`);
      console.log('─'.repeat(80));
      console.log(afterText);
      console.log('─'.repeat(80));

      // Check if it contains company name text
      const hasCompanyName = afterText.toLowerCase().includes('công ty') ||
                             afterText.toLowerCase().includes('kiên thành');

      if (hasCompanyName) {
        console.log('⚠️  CONTAINS company name text after variable!');
      }
    }

    console.log('\n');
  }
}

checkAfterLastCompanyName().catch(console.error);

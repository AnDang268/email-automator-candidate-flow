/**
 * Check all email templates structure and signature format
 */

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

async function checkAllTemplates() {
  const { data: templates } = await supabase
    .from('email_templates')
    .select('template_code, template_name, body_template')
    .eq('is_active', true)
    .order('template_code');

  if (!templates) return;

  console.log('📧 CHECKING ALL EMAIL TEMPLATES');
  console.log('═'.repeat(80));
  console.log();

  for (const template of templates) {
    const body = template.body_template || '';
    const hasSignature = body.includes('Trân trọng') || body.includes('Phòng Nhân sự');
    const endsWithSignature = body.trim().endsWith('Bộ phận Hành chính – Nhân sự');

    // Count {{companyName}} occurrences
    const companyNameCount = (body.match(/\{\{companyName\}\}/g) || []).length;

    console.log(`📄 ${template.template_code}`);
    console.log(`   ${template.template_name}`);
    console.log(`   Signature section: ${hasSignature ? '✅ Yes' : '❌ No'}`);
    console.log(`   {{companyName}} count: ${companyNameCount}`);
    console.log(`   Ends with signature: ${endsWithSignature ? '✅ Yes' : '⚠️ No'}`);

    if (hasSignature && endsWithSignature) {
      console.log(`   ✅ Will get HTML signature (Pattern 6 match)`);
    } else if (hasSignature && !endsWithSignature) {
      console.log(`   ⚠️  Has signature but unusual ending`);
      console.log(`   Last 80 chars: "${body.slice(-80)}"`);
    } else {
      console.log(`   ⚠️  No standard signature - may not get HTML signature`);
      console.log(`   Last 80 chars: "${body.slice(-80)}"`);
    }

    console.log();
  }

  console.log('═'.repeat(80));
  console.log('📋 SUMMARY:');
  console.log();
  console.log('Templates ending with "Bộ phận Hành chính – Nhân sự":');
  console.log('  → Will automatically get HTML signature with logo');
  console.log();
  console.log('Templates with other endings:');
  console.log('  → May need manual review or additional pattern matching');
  console.log();
}

checkAllTemplates().catch(console.error);

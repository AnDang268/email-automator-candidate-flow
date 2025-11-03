/**
 * Test script: Preview fix for duplicate {{companyName}} in templates
 * Does NOT modify database - only shows before/after comparison
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

function countOccurrences(text: string, search: string): number {
  return (text.length - text.replace(new RegExp(search, 'g'), '').length) / search.length;
}

function fixTemplate(originalBody: string): string {
  let newBody = originalBody;

  // Check if template has signature section
  const hasSignature = newBody.includes('Trân trọng') ||
                       newBody.includes('Phòng Nhân sự') ||
                       newBody.includes('Bộ phận Hành chính');

  // Remove ALL occurrences of {{companyName}}
  newBody = newBody.replace(/\{\{companyName\}\}/g, '');

  // Clean up extra blank lines
  newBody = newBody.replace(/(\r?\n){3,}/g, '\n\n');

  // Add ONE {{companyName}} back at the end if signature exists
  if (hasSignature) {
    newBody = newBody.trimEnd();
    newBody = newBody + '\n{{companyName}}';
  }

  return newBody;
}

async function testFix() {
  console.log('🧪 TEST: Preview fix for duplicate {{companyName}}\n');
  console.log('═'.repeat(80));
  console.log('This is a READ-ONLY test - database will NOT be modified');
  console.log('═'.repeat(80));
  console.log();

  // Get all templates with {{companyName}}
  const { data: templates, error } = await supabase
    .from('email_templates')
    .select('template_code, template_name, body_template')
    .eq('is_active', true)
    .ilike('body_template', '%{{companyName}}%')
    .order('template_code');

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  if (!templates || templates.length === 0) {
    console.log('No templates found with {{companyName}}');
    return;
  }

  let totalTemplates = 0;
  let templatesNeedingFix = 0;

  for (const template of templates) {
    totalTemplates++;
    const originalBody = template.body_template || '';
    const beforeCount = countOccurrences(originalBody, '{{companyName}}');

    if (beforeCount <= 1) {
      console.log(`✅ ${template.template_code}`);
      console.log(`   Status: OK (${beforeCount} occurrence)`);
      console.log();
      continue;
    }

    templatesNeedingFix++;

    // Apply fix (in memory only)
    const fixedBody = fixTemplate(originalBody);
    const afterCount = countOccurrences(fixedBody, '{{companyName}}');

    console.log(`⚠️  ${template.template_code}`);
    console.log(`   Template: ${template.template_name}`);
    console.log(`   Before: ${beforeCount} occurrences`);
    console.log(`   After: ${afterCount} occurrence(s)`);
    console.log();

    // Show where {{companyName}} appears
    console.log('   📍 BEFORE - {{companyName}} positions:');
    let index = 0;
    let position = 1;
    while ((index = originalBody.indexOf('{{companyName}}', index)) !== -1) {
      const before = originalBody.substring(Math.max(0, index - 40), index);
      const after = originalBody.substring(index + 15, Math.min(originalBody.length, index + 55));
      console.log(`   ${position}. ...${before}{{companyName}}${after}...`);
      index += 15;
      position++;
    }

    console.log();
    console.log('   📍 AFTER - {{companyName}} positions:');
    index = 0;
    position = 1;
    while ((index = fixedBody.indexOf('{{companyName}}', index)) !== -1) {
      const before = fixedBody.substring(Math.max(0, index - 40), index);
      const after = fixedBody.substring(index + 15, Math.min(fixedBody.length, index + 55));
      console.log(`   ${position}. ...${before}{{companyName}}${after}...`);
      index += 15;
      position++;
    }

    console.log();
    console.log('   📝 DIFF - Last 150 characters:');
    console.log('   BEFORE:');
    console.log('   ' + originalBody.slice(-150).replace(/\n/g, '\n   '));
    console.log();
    console.log('   AFTER:');
    console.log('   ' + fixedBody.slice(-150).replace(/\n/g, '\n   '));

    console.log();
    console.log('─'.repeat(80));
    console.log();
  }

  console.log();
  console.log('═'.repeat(80));
  console.log('📊 SUMMARY');
  console.log('═'.repeat(80));
  console.log(`Total templates checked: ${totalTemplates}`);
  console.log(`Templates OK: ${totalTemplates - templatesNeedingFix}`);
  console.log(`Templates needing fix: ${templatesNeedingFix}`);
  console.log();

  if (templatesNeedingFix > 0) {
    console.log('⚠️  Next steps:');
    console.log('1. Review the BEFORE/AFTER comparison above');
    console.log('2. If looks good, confirm with user');
    console.log('3. Run migration: npx supabase db push');
    console.log();
    console.log('Migration file: supabase/migrations/20251103000003_remove_duplicate_company_name_after_signature.sql');
  } else {
    console.log('✅ All templates are already correct!');
  }

  console.log();
}

testFix().catch(console.error);

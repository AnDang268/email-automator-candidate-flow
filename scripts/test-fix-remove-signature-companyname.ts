/**
 * Test script: Preview removing {{companyName}} from signature section only
 * Does NOT modify database - only shows before/after comparison
 *
 * Strategy: Remove {{companyName}} that appears AFTER "Phòng Nhân sự" (signature section)
 * Keep {{companyName}} that appears BEFORE "Phòng Nhân sự" (body text)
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

  // Find position of "Phòng Nhân sự" (signature marker)
  const signaturePos = newBody.indexOf('Phòng Nhân sự');

  if (signaturePos === -1) {
    return newBody; // No signature section, return as-is
  }

  // Split into body (before signature) and signature (after)
  const bodyPart = newBody.substring(0, signaturePos);
  const signaturePart = newBody.substring(signaturePos);

  // Remove {{companyName}} from signature part only
  const fixedSignaturePart = signaturePart.replace(/\{\{companyName\}\}/g, '');

  // Reconstruct
  newBody = bodyPart + fixedSignaturePart;

  // Clean up extra blank lines
  newBody = newBody.replace(/(\r?\n){3,}/g, '\n\n');
  newBody = newBody.trimEnd();

  return newBody;
}

async function testFix() {
  console.log('🧪 TEST: Remove {{companyName}} from signature section only\n');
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

    // Check if signature has {{companyName}}
    const signaturePos = originalBody.indexOf('Phòng Nhân sự');
    const hasSignature = signaturePos > -1;
    const signaturePart = hasSignature ? originalBody.substring(signaturePos) : '';
    const signatureHasCompanyName = signaturePart.includes('{{companyName}}');

    if (!signatureHasCompanyName) {
      console.log(`✅ ${template.template_code}`);
      console.log(`   Status: OK (${beforeCount} occurrence(s), none in signature)`);
      console.log();
      continue;
    }

    templatesNeedingFix++;

    // Apply fix (in memory only)
    const fixedBody = fixTemplate(originalBody);
    const afterCount = countOccurrences(fixedBody, '{{companyName}}');

    console.log(`⚠️  ${template.template_code}`);
    console.log(`   Template: ${template.template_name}`);
    console.log(`   Before: ${beforeCount} occurrence(s)`);
    console.log(`   After: ${afterCount} occurrence(s)`);
    console.log();

    // Show where {{companyName}} appears BEFORE
    console.log('   📍 BEFORE - {{companyName}} positions:');
    let index = 0;
    let position = 1;
    while ((index = originalBody.indexOf('{{companyName}}', index)) !== -1) {
      const lineNum = originalBody.substring(0, index).split('\n').length;
      const before = originalBody.substring(Math.max(0, index - 40), index);
      const after = originalBody.substring(index + 15, Math.min(originalBody.length, index + 55));

      // Check if this is in signature
      const inSignature = signaturePos > -1 && index > signaturePos;
      const marker = inSignature ? '🗑️  [SIGNATURE - WILL REMOVE]' : '✅ [BODY - KEEP]';

      console.log(`   ${position}. Line ${lineNum}: ${marker}`);
      console.log(`      ...${before}{{companyName}}${after}...`);
      index += 15;
      position++;
    }

    console.log();
    console.log('   📍 AFTER - {{companyName}} positions:');
    if (afterCount === 0) {
      console.log('   (No occurrences - all removed from signature)');
    } else {
      index = 0;
      position = 1;
      while ((index = fixedBody.indexOf('{{companyName}}', index)) !== -1) {
        const lineNum = fixedBody.substring(0, index).split('\n').length;
        const before = fixedBody.substring(Math.max(0, index - 40), index);
        const after = fixedBody.substring(index + 15, Math.min(fixedBody.length, index + 55));
        console.log(`   ${position}. Line ${lineNum}:`);
        console.log(`      ...${before}{{companyName}}${after}...`);
        index += 15;
        position++;
      }
    }

    console.log();
    console.log('   📝 DIFF - Last 200 characters:');
    console.log('   BEFORE:');
    console.log('   ' + originalBody.slice(-200).replace(/\n/g, '\n   '));
    console.log();
    console.log('   AFTER:');
    console.log('   ' + fixedBody.slice(-200).replace(/\n/g, '\n   '));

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
    console.log('2. Verify that:');
    console.log('   - {{companyName}} in signature section is removed ✅');
    console.log('   - {{companyName}} in body text is kept ✅');
    console.log('   - HTML signature will auto-add company name ✅');
    console.log('3. If looks good, run migration:');
    console.log('   npx supabase db push');
    console.log();
    console.log('Migration: supabase/migrations/20251103000004_remove_signature_companyname_only.sql');
  } else {
    console.log('✅ All templates are already correct!');
  }

  console.log();
}

testFix().catch(console.error);

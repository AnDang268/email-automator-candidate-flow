/**
 * Apply fix: Remove {{companyName}} from signature section
 * This script executes the migration logic directly
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function applyFix() {
  console.log('🔧 Applying fix: Remove {{companyName}} from signature section\n');
  console.log('═'.repeat(80));
  console.log('⚠️  WARNING: This will MODIFY the database');
  console.log('═'.repeat(80));
  console.log();

  // Step 1: Check current state
  console.log('📋 Step 1: Checking current state...\n');

  const { data: templates, error: fetchError } = await supabase
    .from('email_templates')
    .select('id, template_code, body_template')
    .eq('is_active', true)
    .ilike('body_template', '%{{companyName}}%')
    .order('template_code');

  if (fetchError) {
    console.error('❌ Error fetching templates:', fetchError);
    return;
  }

  if (!templates || templates.length === 0) {
    console.log('✅ No templates with {{companyName}} found');
    return;
  }

  // Analyze templates
  const needsFix: any[] = [];

  for (const template of templates) {
    const body = template.body_template || '';
    const signaturePos = body.indexOf('Phòng Nhân sự');

    if (signaturePos > -1) {
      const signaturePart = body.substring(signaturePos);
      if (signaturePart.includes('{{companyName}}')) {
        needsFix.push(template);
        console.log(`⚠️  ${template.template_code}: Has {{companyName}} in signature`);
      } else {
        console.log(`✅ ${template.template_code}: OK`);
      }
    } else {
      console.log(`⏭️  ${template.template_code}: No signature section`);
    }
  }

  console.log();
  console.log(`📊 Found ${needsFix.length} template(s) needing fix\n`);

  if (needsFix.length === 0) {
    console.log('✅ All templates are already correct!');
    return;
  }

  // Step 2: Apply fix
  console.log('🔧 Step 2: Applying fix...\n');

  let successCount = 0;
  let errorCount = 0;

  for (const template of needsFix) {
    try {
      let newBody = template.body_template || '';

      // Find position of "Phòng Nhân sự" (signature marker)
      const signaturePos = newBody.indexOf('Phòng Nhân sự');

      if (signaturePos > -1) {
        // Split into body and signature
        const bodyPart = newBody.substring(0, signaturePos);
        const signaturePart = newBody.substring(signaturePos);

        // Remove {{companyName}} from signature part only
        const fixedSignaturePart = signaturePart.replace(/\{\{companyName\}\}/g, '');

        // Reconstruct
        newBody = bodyPart + fixedSignaturePart;

        // Clean up extra blank lines
        newBody = newBody.replace(/(\r?\n){3,}/g, '\n\n');
        newBody = newBody.trimEnd();

        // Update template
        const { error: updateError } = await supabase
          .from('email_templates')
          .update({
            body_template: newBody,
            updated_at: new Date().toISOString()
          })
          .eq('id', template.id);

        if (updateError) {
          console.error(`❌ Error updating ${template.template_code}:`, updateError);
          errorCount++;
        } else {
          console.log(`✅ Fixed: ${template.template_code}`);
          successCount++;
        }
      }
    } catch (error) {
      console.error(`❌ Error processing ${template.template_code}:`, error);
      errorCount++;
    }
  }

  console.log();
  console.log('═'.repeat(80));
  console.log('📊 SUMMARY');
  console.log('═'.repeat(80));
  console.log(`✅ Successfully updated: ${successCount}`);
  console.log(`❌ Failed: ${errorCount}`);
  console.log();

  // Step 3: Verify fix
  console.log('🔍 Step 3: Verifying fix...\n');

  const { data: verifyTemplates } = await supabase
    .from('email_templates')
    .select('template_code, body_template')
    .eq('is_active', true)
    .ilike('body_template', '%{{companyName}}%')
    .order('template_code');

  if (verifyTemplates) {
    let allGood = true;

    for (const template of verifyTemplates) {
      const body = template.body_template || '';
      const signaturePos = body.indexOf('Phòng Nhân sự');

      if (signaturePos > -1) {
        const signaturePart = body.substring(signaturePos);
        const signatureSection = signaturePart.substring(0, 150); // Check last 150 chars

        if (signatureSection.includes('{{companyName}}')) {
          console.log(`⚠️  ${template.template_code}: STILL has {{companyName}} in signature`);
          allGood = false;
        } else {
          console.log(`✅ ${template.template_code}: Verified - no {{companyName}} in signature`);
        }
      }
    }

    console.log();
    if (allGood) {
      console.log('═'.repeat(80));
      console.log('✅ SUCCESS: All templates fixed!');
      console.log('═'.repeat(80));
      console.log();
      console.log('Templates now end with:');
      console.log('  Trân trọng,');
      console.log('  ');
      console.log('  Phòng Nhân sự');
      console.log('  Bộ phận Hành chính – Nhân sự');
      console.log();
      console.log('HTML signature will automatically add:');
      console.log('  CÔNG TY TNHH KIÊN THÀNH TÍN');
      console.log('  Địa chỉ: ...');
      console.log('  MST: 0311814107');
      console.log('  ĐT: ...');
    } else {
      console.log('⚠️  Some templates still have issues - manual review needed');
    }
  }
}

applyFix().catch(console.error);

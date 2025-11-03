/**
 * Apply fix: Remove {{companyName}} from signature section
 * Using SERVICE_ROLE key to bypass RLS
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, serviceRoleKey);

async function applyFix() {
  console.log('🔧 Applying fix: Remove {{companyName}} from signature section\n');
  console.log('Using service role key:', serviceRoleKey.substring(0, 20) + '...');
  console.log('═'.repeat(80));
  console.log('⚠️  WARNING: This will MODIFY the database');
  console.log('═'.repeat(80));
  console.log();

  // Step 1: Check current state
  console.log('📋 Step 1: Checking current state...\n');

  const { data: templates, error: fetchError } = await supabase
    .from('email_templates')
    .select('id, template_code, body_template, updated_at')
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

  console.log(`Found ${templates.length} template(s) with {{companyName}}\n`);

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
        console.log(`✅ ${template.template_code}: OK (no {{companyName}} in signature)`);
      }
    } else {
      const bodyOccurrences = (body.match(/\{\{companyName\}\}/g) || []).length;
      console.log(`⏭️  ${template.template_code}: No signature section (${bodyOccurrences} occurrence(s))`);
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
      const originalBody = newBody;

      // Find position of "Phòng Nhân sự" (signature marker)
      const signaturePos = newBody.indexOf('Phòng Nhân sự');

      if (signaturePos > -1) {
        // Split into body and signature
        const bodyPart = newBody.substring(0, signaturePos);
        const signaturePart = newBody.substring(signaturePos);

        const beforeCount = (signaturePart.match(/\{\{companyName\}\}/g) || []).length;

        // Remove {{companyName}} from signature part only
        const fixedSignaturePart = signaturePart.replace(/\{\{companyName\}\}/g, '');

        const afterCount = (fixedSignaturePart.match(/\{\{companyName\}\}/g) || []).length;

        // Reconstruct
        newBody = bodyPart + fixedSignaturePart;

        // Clean up extra blank lines
        newBody = newBody.replace(/(\r?\n){3,}/g, '\n\n');
        newBody = newBody.trimEnd();

        console.log(`   Processing ${template.template_code}:`);
        console.log(`   - Removed ${beforeCount} occurrence(s) from signature`);
        console.log(`   - Body length: ${originalBody.length} → ${newBody.length}`);

        // Update template
        const { data: updateData, error: updateError } = await supabase
          .from('email_templates')
          .update({
            body_template: newBody,
            updated_at: new Date().toISOString()
          })
          .eq('id', template.id)
          .select('id, template_code, updated_at');

        if (updateError) {
          console.error(`   ❌ Error updating ${template.template_code}:`, updateError);
          errorCount++;
        } else if (updateData && updateData.length > 0) {
          console.log(`   ✅ Fixed: ${template.template_code} (updated_at: ${updateData[0].updated_at})`);
          successCount++;
        } else {
          console.log(`   ⚠️  No data returned for ${template.template_code}`);
          errorCount++;
        }
      }
    } catch (error) {
      console.error(`❌ Error processing ${template.template_code}:`, error);
      errorCount++;
    }
    console.log();
  }

  console.log('═'.repeat(80));
  console.log('📊 SUMMARY');
  console.log('═'.repeat(80));
  console.log(`✅ Successfully updated: ${successCount}`);
  console.log(`❌ Failed: ${errorCount}`);
  console.log();

  if (successCount > 0) {
    // Step 3: Verify fix
    console.log('🔍 Step 3: Verifying fix...\n');

    const { data: verifyTemplates } = await supabase
      .from('email_templates')
      .select('template_code, body_template')
      .eq('is_active', true)
      .in('template_code', needsFix.map(t => t.template_code))
      .order('template_code');

    if (verifyTemplates) {
      let allGood = true;

      for (const template of verifyTemplates) {
        const body = template.body_template || '';
        const signaturePos = body.indexOf('Phòng Nhân sự');

        if (signaturePos > -1) {
          const signaturePart = body.substring(signaturePos);

          if (signaturePart.includes('{{companyName}}')) {
            console.log(`❌ ${template.template_code}: STILL has {{companyName}} in signature`);
            allGood = false;
          } else {
            const totalOccurrences = (body.match(/\{\{companyName\}\}/g) || []).length;
            console.log(`✅ ${template.template_code}: Fixed! (${totalOccurrences} in body, 0 in signature)`);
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
        console.log('⚠️  Some templates still have issues - check output above');
      }
    }
  }
}

applyFix().catch(console.error);

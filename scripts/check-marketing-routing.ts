/**
 * Script to check Marketing routing template configuration
 * Verifies that the 5-round Marketing interview flow is properly set up
 */

// Import from existing client
import { supabase } from '../src/integrations/supabase/client.js';

async function checkMarketingRouting() {
  console.log('\n🔍 Checking Marketing routing template configuration...\n');

  // 1. Check if Marketing department exists
  console.log('1️⃣ Checking Marketing department...');
  const { data: depts, error: deptError } = await supabase
    .from('departments')
    .select('id, name, code')
    .ilike('name', '%marketing%');

  if (deptError) {
    console.error('❌ Error fetching departments:', deptError);
    return;
  }

  if (!depts || depts.length === 0) {
    console.error('❌ Marketing department not found!');
    console.log('   Please create Marketing department first.');
    return;
  }

  const marketingDept = depts[0];
  console.log(`✅ Found Marketing department: "${marketingDept.name}" (ID: ${marketingDept.id})`);

  // 2. Check routing template for Marketing
  console.log('\n2️⃣ Checking Marketing routing template...');
  const { data: templates, error: templateError } = await supabase
    .from('routing_templates')
    .select('*')
    .eq('department_id', marketingDept.id)
    .eq('is_active', true);

  if (templateError) {
    console.error('❌ Error fetching routing templates:', templateError);
    return;
  }

  if (!templates || templates.length === 0) {
    console.error('❌ No routing template found for Marketing department!');
    console.log('   Migration may not have been applied.');
    return;
  }

  const marketingTemplate = templates[0];
  console.log(`✅ Found routing template: "${marketingTemplate.name}"`);
  console.log(`   Description: ${marketingTemplate.description}`);
  console.log(`   Template ID: ${marketingTemplate.id}`);

  // 3. Check interview rounds for Marketing template
  console.log('\n3️⃣ Checking interview rounds...');
  const { data: rounds, error: roundsError } = await supabase
    .from('interview_routing_rules')
    .select('*')
    .eq('routing_template_id', marketingTemplate.id)
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (roundsError) {
    console.error('❌ Error fetching routing rules:', roundsError);
    return;
  }

  if (!rounds || rounds.length === 0) {
    console.error('❌ No interview rounds found for Marketing template!');
    return;
  }

  console.log(`✅ Found ${rounds.length} interview rounds:`);
  console.log('');

  rounds.forEach((round, index) => {
    const stageIcon = round.is_final_stage ? '🏁' : '📍';
    const interviewerReq = round.requires_interviewer ? '👥 Requires Interviewer' : '📄 No Interviewer Required';

    console.log(`   ${stageIcon} Round ${index + 1}: ${round.stage_name}`);
    console.log(`      Stage: ${round.stage}`);
    console.log(`      Next Stage: ${round.next_stage || 'END'}`);
    console.log(`      ${interviewerReq}`);
    console.log(`      Display Order: ${round.display_order}`);
    console.log('');
  });

  // 4. Verify expected 5 rounds
  console.log('4️⃣ Verification Results:');

  if (rounds.length === 5) {
    console.log('✅ PASS: Marketing template has exactly 5 rounds');
  } else {
    console.log(`❌ FAIL: Expected 5 rounds, but found ${rounds.length}`);
  }

  const expectedStages = ['screening', 'phone_interview', 'interview_r1', 'interview_r2', 'final_decision'];
  const actualStages = rounds.map(r => r.stage);
  const allStagesPresent = expectedStages.every(s => actualStages.includes(s));

  if (allStagesPresent) {
    console.log('✅ PASS: All expected stages are present');
  } else {
    console.log('❌ FAIL: Missing expected stages');
    console.log('   Expected:', expectedStages.join(', '));
    console.log('   Actual:', actualStages.join(', '));
  }

  console.log('\n📊 Summary:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Department: ${marketingDept.name}`);
  console.log(`Template: ${marketingTemplate.name}`);
  console.log(`Rounds: ${rounds.length}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// Run the check
checkMarketingRouting()
  .then(() => {
    console.log('✅ Check complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error during check:', error);
    process.exit(1);
  });

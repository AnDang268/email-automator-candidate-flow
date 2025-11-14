/**
 * Debug script to check routing templates in database
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkRoutingTemplates() {
  console.log('🔍 Checking routing templates...\n');

  // 1. Check routing templates
  const { data: templates, error: templatesError } = await supabase
    .from('routing_templates')
    .select('*')
    .order('created_at', { ascending: false });

  if (templatesError) {
    console.error('❌ Error fetching routing templates:', templatesError);
  } else {
    console.log(`✅ Found ${templates?.length || 0} routing templates:`);
    templates?.forEach(t => {
      console.log(`  - ${t.name} (dept_id: ${t.department_id}, active: ${t.is_active})`);
    });
    console.log();
  }

  // 2. Check departments
  const { data: departments, error: deptsError } = await supabase
    .from('departments')
    .select('id, name, code')
    .order('id', { ascending: true });

  if (deptsError) {
    console.error('❌ Error fetching departments:', deptsError);
  } else {
    console.log(`✅ Found ${departments?.length || 0} departments:`);
    departments?.forEach(d => {
      console.log(`  - [${d.id}] ${d.name} (${d.code})`);
    });
    console.log();
  }

  // 3. Check interview routing rules
  const { data: rules, error: rulesError } = await supabase
    .from('interview_routing_rules')
    .select('*')
    .order('routing_template_id', { ascending: true })
    .order('display_order', { ascending: true });

  if (rulesError) {
    console.error('❌ Error fetching routing rules:', rulesError);
  } else {
    console.log(`✅ Found ${rules?.length || 0} routing rules:`);

    // Group by template
    const rulesByTemplate = rules?.reduce((acc, rule) => {
      const key = rule.routing_template_id || 'null';
      if (!acc[key]) acc[key] = [];
      acc[key].push(rule);
      return acc;
    }, {} as Record<string, any[]>);

    Object.entries(rulesByTemplate || {}).forEach(([templateId, rules]) => {
      console.log(`\n  Template: ${templateId}`);
      rules.forEach(r => {
        console.log(`    ${r.display_order}. ${r.stage_name} (${r.stage}) → ${r.next_stage || 'END'}`);
      });
    });
    console.log();
  }

  // 4. Check sample candidate with application
  console.log('🔍 Checking sample candidate "Dương Lê Yến Ngọc"...\n');

  const { data: candidates, error: candError } = await supabase
    .from('candidates')
    .select('id, full_name, routing_template_id')
    .ilike('full_name', '%Dương Lê Yến Ngọc%')
    .limit(1);

  if (candError) {
    console.error('❌ Error fetching candidate:', candError);
  } else if (candidates && candidates.length > 0) {
    const candidate = candidates[0];
    console.log(`✅ Found candidate: ${candidate.full_name}`);
    console.log(`   - ID: ${candidate.id}`);
    console.log(`   - routing_template_id: ${candidate.routing_template_id || 'NULL'}\n`);

    // Check applications
    const { data: apps, error: appsError } = await supabase
      .from('applications')
      .select('id, position, department, routing_template_id, created_at')
      .eq('candidate_id', candidate.id)
      .order('created_at', { ascending: false });

    if (appsError) {
      console.error('❌ Error fetching applications:', appsError);
    } else {
      console.log(`   Applications (${apps?.length || 0}):`);
      apps?.forEach(app => {
        console.log(`     - ${app.position} @ ${app.department}`);
        console.log(`       routing_template_id: ${app.routing_template_id || 'NULL'}`);
        console.log(`       created: ${app.created_at}`);
      });
    }
  } else {
    console.log('⚠️  Candidate not found');
  }
}

checkRoutingTemplates()
  .then(() => {
    console.log('\n✅ Debug complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  });

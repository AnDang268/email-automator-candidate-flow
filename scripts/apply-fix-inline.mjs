import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function fix() {
  console.log('🚀 Applying Marketing 5-round fix...\n');

  // Find Marketing department
  const { data: depts } = await supabase
    .from('departments')
    .select('id, name')
    .or('name.ilike.%marketing%,code.ilike.%MKT%')
    .limit(1);

  if (!depts || depts.length === 0) {
    throw new Error('Marketing department not found');
  }

  const dept = depts[0];
  console.log(`✅ Found: ${dept.name} (ID: ${dept.id})`);

  // Check template
  const { data: templates } = await supabase
    .from('routing_templates')
    .select('id')
    .eq('department_id', dept.id)
    .eq('is_active', true);

  let templateId;

  if (templates && templates.length > 0) {
    templateId = templates[0].id;
    console.log(`✅ Found template: ${templateId}`);

    // Delete old rules
    await supabase
      .from('interview_routing_rules')
      .delete()
      .eq('routing_template_id', templateId);
    console.log('✅ Deleted old rules');
  } else {
    // Create template
    const { data: newTemplate } = await supabase
      .from('routing_templates')
      .insert({
        name: 'Route tuyển dụng Marketing',
        description: 'Quy trình phỏng vấn cho bộ phận Marketing - 5 vòng chuyên sâu',
        department_id: dept.id,
        is_active: true
      })
      .select()
      .single();

    templateId = newTemplate.id;
    console.log(`✅ Created template: ${templateId}`);
  }

  // Create 5 rounds
  const rounds = [
    { stage: 'screening', stage_name: 'Sàng lọc CV', next_stage: 'phone_interview', display_order: 1, is_final_stage: false, requires_interviewer: false },
    { stage: 'phone_interview', stage_name: 'Phỏng vấn qua điện thoại', next_stage: 'interview_r1', display_order: 2, is_final_stage: false, requires_interviewer: true },
    { stage: 'interview_r1', stage_name: 'Phỏng vấn chuyên môn Marketing', next_stage: 'interview_r2', display_order: 3, is_final_stage: false, requires_interviewer: true },
    { stage: 'interview_r2', stage_name: 'Phỏng vấn với Giám đốc Marketing', next_stage: 'final_decision', display_order: 4, is_final_stage: false, requires_interviewer: true },
    { stage: 'final_decision', stage_name: 'Quyết định tuyển dụng', next_stage: null, display_order: 5, is_final_stage: true, requires_interviewer: false }
  ].map(r => ({
    ...r,
    routing_template_id: templateId,
    default_roles: ['hr'],
    min_interviewers: 1,
    max_interviewers: 1,
    auto_assign: false,
    is_active: true,
    department_id: dept.id
  }));

  await supabase.from('interview_routing_rules').insert(rounds);
  console.log('✅ Created 5 rounds\n');

  // Verify
  const { data: rules } = await supabase
    .from('interview_routing_rules')
    .select('stage_name')
    .eq('routing_template_id', templateId)
    .order('display_order');

  console.log(`✅ SUCCESS! Marketing now has ${rules.length} rounds:`);
  rules.forEach((r, i) => console.log(`  ${i+1}. ${r.stage_name}`));
  console.log('\n🎉 Refresh your browser to see the changes!');
}

fix().catch(console.error);

#!/usr/bin/env node
/**
 * Script to apply Marketing routing template fix directly to database
 * This runs the migration content to ensure Marketing has 5 rounds
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  console.error('Required: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function applyMigration() {
  console.log('\n🚀 Applying Marketing 5-round routing template fix...\n');

  try {
    // Read the SQL migration file
    const migrationPath = path.join(process.cwd(), 'scripts', 'apply-marketing-fix.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');

    console.log('📄 Loaded migration SQL');
    console.log('🔄 Executing migration...\n');

    // Execute the SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      // If exec_sql doesn't exist, try direct execution
      console.log('⚠️  exec_sql function not available, trying alternative method...\n');

      // Alternative: Execute step by step
      await executeMigrationSteps();
    } else {
      console.log('✅ Migration executed successfully!\n');
      console.log(data);
    }

    // Verify the fix
    await verifyFix();

  } catch (error) {
    console.error('❌ Error applying migration:', error);
    process.exit(1);
  }
}

async function executeMigrationSteps() {
  console.log('📝 Executing migration steps manually...\n');

  // Step 1: Find Marketing department
  console.log('1️⃣ Finding Marketing department...');
  const { data: depts, error: deptError } = await supabase
    .from('departments')
    .select('id, name, code')
    .or('name.ilike.%marketing%,code.ilike.%MKT%');

  if (deptError) throw deptError;

  if (!depts || depts.length === 0) {
    throw new Error('Marketing department not found! Please create it first.');
  }

  const dept = depts[0];
  console.log(`✅ Found: ${dept.name} (ID: ${dept.id})\n`);

  // Step 2: Check if template exists
  console.log('2️⃣ Checking for existing Marketing routing template...');
  const { data: existingTemplates } = await supabase
    .from('routing_templates')
    .select('id, name')
    .eq('department_id', dept.id)
    .eq('is_active', true);

  let templateId;

  if (existingTemplates && existingTemplates.length > 0) {
    templateId = existingTemplates[0].id;
    console.log(`✅ Found existing template: ${existingTemplates[0].name} (ID: ${templateId})`);
    console.log('   Updating template...\n');

    // Update template
    await supabase
      .from('routing_templates')
      .update({
        name: 'Route tuyển dụng Marketing',
        description: 'Quy trình phỏng vấn cho bộ phận Marketing - 5 vòng chuyên sâu',
        updated_at: new Date().toISOString()
      })
      .eq('id', templateId);

    // Delete old rules
    console.log('   Deleting old routing rules...');
    await supabase
      .from('interview_routing_rules')
      .delete()
      .eq('routing_template_id', templateId);
    console.log('   ✅ Deleted old rules\n');

  } else {
    console.log('⚠️  No existing template found, creating new one...\n');

    // Create new template
    const { data: newTemplate, error: createError } = await supabase
      .from('routing_templates')
      .insert({
        name: 'Route tuyển dụng Marketing',
        description: 'Quy trình phỏng vấn cho bộ phận Marketing - 5 vòng chuyên sâu',
        department_id: dept.id,
        is_active: true
      })
      .select()
      .single();

    if (createError) throw createError;
    templateId = newTemplate.id;
    console.log(`✅ Created new template (ID: ${templateId})\n`);
  }

  // Step 3: Create 5 routing rules
  console.log('3️⃣ Creating 5 interview rounds...');

  const rounds = [
    {
      routing_template_id: templateId,
      stage: 'screening',
      stage_name: 'Sàng lọc CV',
      next_stage: 'phone_interview',
      requires_interviewer: false,
      default_roles: ['hr', 'recruiter'],
      min_interviewers: 1,
      max_interviewers: 1,
      auto_assign: false,
      display_order: 1,
      is_final_stage: false,
      is_active: true,
      department_id: dept.id
    },
    {
      routing_template_id: templateId,
      stage: 'phone_interview',
      stage_name: 'Phỏng vấn qua điện thoại',
      next_stage: 'interview_r1',
      requires_interviewer: true,
      default_roles: ['hr', 'marketing_manager'],
      min_interviewers: 1,
      max_interviewers: 1,
      auto_assign: true,
      display_order: 2,
      is_final_stage: false,
      is_active: true,
      department_id: dept.id
    },
    {
      routing_template_id: templateId,
      stage: 'interview_r1',
      stage_name: 'Phỏng vấn chuyên môn Marketing',
      next_stage: 'interview_r2',
      requires_interviewer: true,
      default_roles: ['marketing_manager', 'marketing_lead'],
      min_interviewers: 1,
      max_interviewers: 2,
      auto_assign: true,
      display_order: 3,
      is_final_stage: false,
      is_active: true,
      department_id: dept.id
    },
    {
      routing_template_id: templateId,
      stage: 'interview_r2',
      stage_name: 'Phỏng vấn với Giám đốc Marketing',
      next_stage: 'final_decision',
      requires_interviewer: true,
      default_roles: ['director', 'marketing_director'],
      min_interviewers: 1,
      max_interviewers: 1,
      auto_assign: false,
      display_order: 4,
      is_final_stage: false,
      is_active: true,
      department_id: dept.id
    },
    {
      routing_template_id: templateId,
      stage: 'final_decision',
      stage_name: 'Quyết định tuyển dụng',
      next_stage: null,
      requires_interviewer: false,
      default_roles: ['hr_manager', 'director'],
      min_interviewers: 1,
      max_interviewers: 1,
      auto_assign: false,
      display_order: 5,
      is_final_stage: true,
      is_active: true,
      department_id: dept.id
    }
  ];

  const { error: insertError } = await supabase
    .from('interview_routing_rules')
    .insert(rounds);

  if (insertError) throw insertError;

  console.log('✅ Created 5 interview rounds\n');
}

async function verifyFix() {
  console.log('4️⃣ Verifying fix...\n');

  // Get Marketing department
  const { data: depts } = await supabase
    .from('departments')
    .select('id, name')
    .or('name.ilike.%marketing%,code.ilike.%MKT%')
    .limit(1);

  if (!depts || depts.length === 0) {
    console.log('⚠️  Cannot verify: Marketing department not found');
    return;
  }

  const dept = depts[0];

  // Get routing template
  const { data: templates } = await supabase
    .from('routing_templates')
    .select('id, name')
    .eq('department_id', dept.id)
    .eq('is_active', true);

  if (!templates || templates.length === 0) {
    console.log('⚠️  Cannot verify: No routing template found');
    return;
  }

  const template = templates[0];

  // Get routing rules
  const { data: rules } = await supabase
    .from('interview_routing_rules')
    .select('stage, stage_name, next_stage, display_order')
    .eq('routing_template_id', template.id)
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  console.log('=================================================================');
  console.log('✅ Marketing Routing Template Verification');
  console.log('=================================================================');
  console.log(`Department: ${dept.name} (ID: ${dept.id})`);
  console.log(`Template: ${template.name} (ID: ${template.id})`);
  console.log(`Interview Rounds: ${rules?.length || 0}\n`);

  if (rules && rules.length > 0) {
    rules.forEach((rule, i) => {
      console.log(`  ${i + 1}. ${rule.stage_name}`);
      console.log(`     Stage: ${rule.stage}`);
      console.log(`     Next: ${rule.next_stage || 'END'}\n`);
    });
  }

  if (rules && rules.length === 5) {
    console.log('✅ SUCCESS! Marketing template has 5 rounds');
    console.log('   Refresh your browser to see the changes!');
  } else {
    console.log(`⚠️  WARNING: Expected 5 rounds but found ${rules?.length || 0}`);
  }

  console.log('=================================================================\n');
}

// Run the migration
applyMigration()
  .then(() => {
    console.log('✅ Migration complete!');
    console.log('   Please refresh your browser to see 5 interview rounds.\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });

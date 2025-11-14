/**
 * Script to verify and ensure routing templates exist in database
 *
 * This script ensures that:
 * 1. Default routing template exists
 * 2. Default template has routing rules configured
 * 3. No candidates should fall back to hardcoded stages
 */

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

// Helper to make Supabase REST API calls
async function supabaseQuery(table: string, params: Record<string, any> = {}) {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    queryParams.append(key, value);
  });

  const url = `${supabaseUrl}/rest/v1/${table}?${queryParams.toString()}`;

  const response = await fetch(url, {
    headers: {
      'apikey': supabaseKey,
      'Authorization': `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }

  return response.json();
}

async function verifyRoutingTemplates() {
  console.log('🔍 Checking routing templates in database...\n');

  try {
    // 1. Check if any routing templates exist
    const templates = await supabaseQuery('routing_templates', {
      'select': '*',
      'is_active': 'eq.true'
    });

    console.log(`📊 Found ${templates?.length || 0} active routing template(s)`);

    if (!templates || templates.length === 0) {
      console.warn('\n⚠️  WARNING: No routing templates found in database!');
      console.warn('⚠️  This means all evaluations will use hardcoded fallback stages.');
      console.warn('⚠️  Please run the seed migration: 20251114000002_seed_sample_routing_templates.sql\n');
      return false;
    }

    // 2. Check for default template (department_id = NULL)
    const defaultTemplate = templates.find(t => t.department_id === null);

    if (!defaultTemplate) {
      console.warn('\n⚠️  WARNING: No default routing template found!');
      console.warn('⚠️  Candidates without specific department routing will use hardcoded fallback.');
      console.warn('⚠️  Default template should have department_id = NULL\n');
    } else {
      console.log(`✅ Default template found: "${defaultTemplate.name}" (ID: ${defaultTemplate.id})`);
    }

    // 3. List all templates
    console.log('\n📋 Active Routing Templates:');
    console.log('─'.repeat(80));

    for (const template of templates) {
      console.log(`\n📌 ${template.name}`);
      console.log(`   ID: ${template.id}`);
      console.log(`   Department ID: ${template.department_id || 'NULL (default for all)'}`);
      console.log(`   Description: ${template.description || 'N/A'}`);

      // Check rounds for this template
      const rounds = await supabaseQuery('interview_routing_rules', {
        'select': '*',
        'routing_template_id': `eq.${template.id}`,
        'is_active': 'eq.true',
        'order': 'display_order.asc'
      });

      if (!rounds || rounds.length === 0) {
        console.warn(`   ⚠️  WARNING: No routing rules configured for this template!`);
        console.warn(`   ⚠️  Candidates using this template will fall back to hardcoded stages.`);
      } else {
        console.log(`   ✅ ${rounds.length} round(s) configured:`);
        for (const round of rounds) {
          const finalMark = round.is_final_stage ? ' (FINAL)' : '';
          const nextStage = round.next_stage ? ` → ${round.next_stage}` : '';
          console.log(`      ${round.display_order}. ${round.stage_name} (${round.stage})${nextStage}${finalMark}`);
        }
      }
    }

    console.log('\n' + '─'.repeat(80));

    // 4. Check department-specific templates
    const deptTemplates = templates.filter(t => t.department_id !== null);
    console.log(`\n🏢 Department-specific templates: ${deptTemplates.length}`);

    if (deptTemplates.length > 0) {
      for (const template of deptTemplates) {
        // Get department name
        try {
          const depts = await supabaseQuery('departments', {
            'select': 'name',
            'id': `eq.${template.department_id}`
          });
          const dept = depts[0];
          console.log(`   ✅ ${dept?.name || 'Unknown'}: "${template.name}"`);
        } catch (error) {
          console.log(`   ⚠️  Department ID ${template.department_id}: "${template.name}"`);
        }
      }
    }

    console.log('\n✅ Routing templates verification complete!\n');
    return true;

  } catch (error) {
    console.error('❌ Error during verification:', error);
    return false;
  }
}

// Run verification
verifyRoutingTemplates()
  .then((success) => {
    if (!success) {
      console.log('\n💡 TIP: To seed routing templates, run:');
      console.log('   npx supabase db reset  # Resets database and runs all migrations');
      console.log('   OR manually run the seed migration file\n');
    }
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

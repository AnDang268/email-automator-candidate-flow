/**
 * Script to check email templates in database
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkEmailTemplates() {
  console.log('🔍 Checking email templates in database...\n');
  console.log('Database:', supabaseUrl);
  console.log('─'.repeat(80));

  try {
    // Get all email templates
    const { data, error } = await supabase
      .from('email_templates')
      .select('*')
      .order('template_code', { ascending: true });

    if (error) {
      console.error('❌ Error fetching templates:', error);
      return;
    }

    if (!data || data.length === 0) {
      console.log('⚠️  No email templates found in database!');
      console.log('\n📋 Action Required:');
      console.log('   Run: EnhancedEmailTemplateService.initializeDefaultTemplates()');
      console.log('   Or manually insert templates from docs/HR_Email_Templates_KTT.md');
      return;
    }

    console.log(`✅ Found ${data.length} email templates:\n`);

    // Display table header
    console.log('│ Code                        │ Name                       │ Active │ Category    │');
    console.log('├─────────────────────────────┼────────────────────────────┼────────┼─────────────┤');

    // Display each template
    data.forEach(template => {
      const code = (template.template_code || '').padEnd(27);
      const name = (template.template_name || '').padEnd(26);
      const active = template.is_active ? '✅ Yes' : '❌ No ';
      const category = (template.category || 'N/A').padEnd(11);

      console.log(`│ ${code} │ ${name} │ ${active} │ ${category} │`);
    });

    console.log('└─────────────────────────────┴────────────────────────────┴────────┴─────────────┘');

    // Count by status
    const activeCount = data.filter(t => t.is_active).length;
    const inactiveCount = data.length - activeCount;

    console.log(`\n📊 Summary:`);
    console.log(`   Total: ${data.length} templates`);
    console.log(`   Active: ${activeCount} templates`);
    console.log(`   Inactive: ${inactiveCount} templates`);

    // Check for required templates
    console.log(`\n🔍 Required Templates Check:`);
    const requiredTemplates = [
      'TEMPLATE_INTERVIEW_INVITATION',
      'TEMPLATE_JOB_OFFER',
      'TEMPLATE_POLITE_REJECTION',
      'TEMPLATE_PENDING_NOTIFICATION',
      'TEMPLATE_WITHDRAWN_NOTIFICATION',
      'TEMPLATE_GENERAL_INQUIRY',
      'TEMPLATE_FOLLOW_UP'
    ];

    const existingCodes = data.map(t => t.template_code);
    const missingTemplates = requiredTemplates.filter(code => !existingCodes.includes(code));

    if (missingTemplates.length > 0) {
      console.log(`   ⚠️  Missing ${missingTemplates.length} required templates:`);
      missingTemplates.forEach(code => console.log(`      - ${code}`));
    } else {
      console.log(`   ✅ All 7 required templates exist!`);
    }

    // Show sample template content
    if (data.length > 0) {
      console.log(`\n📝 Sample Template (${data[0].template_code}):`);
      console.log(`   Subject: ${data[0].subject_template}`);
      console.log(`   Variables: ${JSON.stringify(data[0].variables || [])}`);
      const bodyPreview = (data[0].body_template || '').substring(0, 100);
      console.log(`   Body Preview: ${bodyPreview}...`);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run the check
checkEmailTemplates().then(() => {
  console.log('\n✅ Check completed!');
  process.exit(0);
}).catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});

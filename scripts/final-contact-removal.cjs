// FINAL removal of "Liên hệ" sections - more aggressive approach
const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const candidateTemplateCodes = [
  'TEMPLATE_POLITE_REJECTION',
  'TEMPLATE_INTERVIEW_INVITATION',
  'TEMPLATE_JOB_OFFER',
  'TEMPLATE_WELCOME',
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'TEMPLATE_THANKS_APPLICATION'
];

function removeContactSection(template) {
  // Split at "Liên hệ:" and keep only the part before it
  const parts = template.split(/\r?\n\r?\nLiên hệ:/);

  if (parts.length > 1) {
    console.log('   🗑️  Found and removing "Liên hệ" section');
    return parts[0].trim(); // Keep only the part before "Liên hệ:"
  }

  // Also check for "Liên hệ:" at the very end
  const cleanedTemplate = template
    .replace(/\r?\nLiên hệ:[\s\S]*$/g, '')
    .replace(/Liên hệ:[\s\S]*$/g, '')
    .trim();

  if (cleanedTemplate !== template) {
    console.log('   🗑️  Found and removing trailing "Liên hệ" section');
    return cleanedTemplate;
  }

  return template;
}

async function finalContactRemoval() {
  console.log('🧹 FINAL removal of "Liên hệ" sections from all candidate templates...\n');

  for (const templateCode of candidateTemplateCodes) {
    try {
      console.log(`🔄 Processing ${templateCode}...`);

      // Get current template
      const getResponse = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?select=body_template&template_code=eq.${templateCode}`, {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
      });

      if (!getResponse.ok) {
        console.error(`❌ Failed to get ${templateCode}: ${getResponse.status}`);
        continue;
      }

      const templates = await getResponse.json();
      if (!templates || templates.length === 0) {
        console.log(`⚠️  Template ${templateCode} not found, skipping...`);
        continue;
      }

      const currentTemplate = templates[0].body_template;

      // Check if it contains "Liên hệ"
      if (!currentTemplate.includes('Liên hệ:')) {
        console.log(`✅ ${templateCode} already clean, no "Liên hệ" section found`);
        continue;
      }

      // Remove contact section
      const cleanedTemplate = removeContactSection(currentTemplate);

      if (cleanedTemplate === currentTemplate) {
        console.log(`⚠️  No changes made to ${templateCode}`);
        continue;
      }

      // Update the template
      const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?template_code=eq.${templateCode}`, {
        method: 'PATCH',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          body_template: cleanedTemplate,
          updated_at: new Date().toISOString()
        })
      });

      if (updateResponse.ok) {
        console.log(`✅ Successfully removed "Liên hệ" section from ${templateCode}`);
        console.log(`   📏 Template length: ${currentTemplate.length} → ${cleanedTemplate.length} chars\n`);
      } else {
        console.error(`❌ Failed to update ${templateCode}: ${updateResponse.status}\n`);
      }

      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 300));

    } catch (error) {
      console.error(`❌ Error processing ${templateCode}:`, error.message);
    }
  }

  console.log('🎉 FINAL contact section removal completed!');
  console.log('\n✅ All candidate templates should now end with company signature only');
  console.log('📧 No more "Liên hệ:" sections should appear in emails');
  console.log('\n🔄 Please refresh the web page and test sending an email to verify the fix');
}

finalContactRemoval().catch(console.error);
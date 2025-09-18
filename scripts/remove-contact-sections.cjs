// Remove "Liên hệ" sections from all candidate templates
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

async function removeContactSections() {
  console.log('🧹 Removing "Liên hệ" sections from all candidate templates...\n');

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

      const currentTemplate = templates[0];
      let cleanedTemplate = currentTemplate.body_template;

      // Check if it contains "Liên hệ"
      if (!cleanedTemplate.includes('Liên hệ:')) {
        console.log(`✅ ${templateCode} already clean, no "Liên hệ" section found`);
        continue;
      }

      // Remove all variations of "Liên hệ" sections
      cleanedTemplate = cleanedTemplate
        // Remove the specific contact section pattern in the template
        .replace(/\r\n\r\nLiên hệ:\r\nEmail:[^}]*}\s*\|\s*Điện thoại:[^}]*}\s*\|\s*Website:[^}]*}$/g, '')
        .replace(/\r\n\r\nLiên hệ:.*$/g, '')
        .replace(/\nLiên hệ:.*$/g, '')
        // Remove contact sections with line breaks
        .replace(/\r\n\r\nLiên hệ:[\s\S]*?(?=\r\n\r\n|$)/g, '')
        .replace(/\nLiên hệ:[\s\S]*?(?=\n\n|$)/g, '')
        // Trim trailing whitespace
        .replace(/\s+$/, '');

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
        console.log(`✅ Removed "Liên hệ" section from ${templateCode}\n`);
      } else {
        console.error(`❌ Failed to update ${templateCode}: ${updateResponse.status}\n`);
      }

      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 300));

    } catch (error) {
      console.error(`❌ Error processing ${templateCode}:`, error.message);
    }
  }

  console.log('🎉 Contact section removal completed!');
  console.log('\n✅ All candidate templates should now end with signature only');
  console.log('📧 No more "Liên hệ" sections in email templates');
}

removeContactSections().catch(console.error);
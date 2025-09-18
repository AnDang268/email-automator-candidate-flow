// Test EnhancedEmailTemplateService directly
const fetch = require('node-fetch');

// Simulate Supabase client call
const testSupabaseCall = async () => {
  try {
    console.log('🔍 Testing direct Supabase call...');

    const response = await fetch('https://gfsokdunlgahmjdarwaf.supabase.co/rest/v1/email_templates?select=*&order=created_at.desc', {
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw',
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('📧 Raw Supabase data count:', data.length);
    console.log('📧 First template sample:', data[0]);

    // Simulate frontend mapping
    const mappedData = data.map(template => ({
      id: template.id,
      name: template.template_name,
      code: template.template_code,
      subject: template.subject_template,
      htmlContent: template.body_template,
      textContent: template.body_template,
      variables: Array.isArray(template.variables) ? template.variables : [],
      category: 'recruitment',
      isActive: template.is_active === true,
      created_at: template.created_at,
      updated_at: template.updated_at
    }));

    console.log('🔄 Mapped data count:', mappedData.length);
    console.log('🔄 First mapped template:', mappedData[0]);

    // Filter active templates
    const activeTemplates = mappedData.filter(template => template.isActive === true);
    console.log('✅ Active templates count:', activeTemplates.length);
    console.log('✅ Active template codes:', activeTemplates.map(t => t.code));

    return { success: true, data: mappedData };

  } catch (error) {
    console.error('❌ Error testing Supabase call:', error);
    return { success: false, error: error.message };
  }
};

testSupabaseCall();
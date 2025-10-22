// Script to initialize SMTP configuration in app_config table
// Run this in browser console on your app

const initSMTPConfig = async () => {
  console.log('🚀 Initializing SMTP config...');
  
  // SMTP configuration data
  const smtpConfigs = [
    { key: 'smtp_host', value: 'smtp.gmail.com', description: 'SMTP server hostname' },
    { key: 'smtp_port', value: '587', description: 'SMTP server port (587 for TLS)' },
    { key: 'smtp_secure', value: 'false', description: 'Use SSL (false for TLS/STARTTLS)' },
    { key: 'smtp_username', value: 'nhansu@kienthanhtin.com', description: 'SMTP login username (email)' },
    { key: 'smtp_password', value: 'dywf pumi yofk tpbv', description: 'Gmail App Password' },
    { key: 'smtp_from_email', value: 'nhansu@kienthanhtin.com', description: 'From email address' },
    { key: 'smtp_from_name', value: 'Kiên Thành Tín HR', description: 'From display name' }
  ];

  try {
    // Get supabase client (assuming it's available globally)
    const { supabase } = window;
    
    if (!supabase) {
      console.error('❌ Supabase client not found. Make sure you run this on the app page.');
      return;
    }

    // Delete existing SMTP configs
    console.log('🗑️ Removing existing SMTP configs...');
    const { error: deleteError } = await supabase
      .from('app_config')
      .delete()
      .in('key', smtpConfigs.map(c => c.key));

    if (deleteError) {
      console.warn('⚠️ Delete error (probably configs don\'t exist):', deleteError.message);
    }

    // Insert new SMTP configs
    console.log('📧 Inserting SMTP configs...');
    const configData = smtpConfigs.map(config => ({
      key: config.key,
      value: config.value,
      description: config.description,
      category: 'email',
      data_type: 'string',
      is_encrypted: config.key === 'smtp_password',
      is_public: false,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    const { data, error } = await supabase
      .from('app_config')
      .insert(configData);

    if (error) {
      console.error('❌ Insert error:', error);
      return;
    }

    console.log('✅ SMTP config initialized successfully!');
    
    // Verify the configuration
    const { data: verifyData, error: verifyError } = await supabase
      .from('app_config')
      .select('key, value, category, is_active')
      .eq('category', 'email')
      .like('key', 'smtp_%');

    if (verifyError) {
      console.error('❌ Verify error:', verifyError);
      return;
    }

    console.log('📋 Current SMTP configuration:');
    verifyData.forEach(config => {
      const displayValue = config.key === 'smtp_password' ? '***HIDDEN***' : config.value;
      console.log(`  ${config.key}: ${displayValue}`);
    });

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
};

// Run the initialization
initSMTPConfig();
/**
 * Test EmailConfigService directly
 */

import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dddsbxlpjpejuvwklyec.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkZHNieGxwanBlanV2d2tseWVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjQ3OTc0MzcsImV4cCI6MjA0MDM3MzQzN30.FsWJUw_p5KnfMLd4hL_fCMGZOY2eenKOqfH5n5S8mcc';
const supabase = createClient(supabaseUrl, supabaseKey);

const testEmailConfigService = async () => {
  console.log('🧪 Testing EmailConfigService directly...');

  try {
    // Test reading email config from app_config
    console.log('📧 Reading email config from app_config table...');

    const { data, error } = await supabase
      .from('app_config')
      .select('*')
      .in('key', [
        'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username',
        'smtp_password', 'smtp_from_email', 'smtp_from_name'
      ]);

    if (error) {
      console.error('❌ Database error:', error);
      return;
    }

    if (!data || data.length === 0) {
      console.log('⚠️ No email config found in app_config table');
      console.log('📝 Available app_config keys:');

      // Show all available keys
      const { data: allKeys } = await supabase
        .from('app_config')
        .select('key, value')
        .limit(20);

      allKeys?.forEach(item => {
        console.log(`  - ${item.key}: ${item.value?.substring(0, 50)}${item.value?.length > 50 ? '...' : ''}`);
      });
      return;
    }

    // Convert app_config array to object
    const configObj = {};
    data.forEach(item => {
      configObj[item.key] = item.value;
    });

    console.log('✅ Email config loaded from app_config:');
    console.log({
      smtp_host: configObj.smtp_host,
      smtp_port: configObj.smtp_port,
      smtp_secure: configObj.smtp_secure,
      smtp_username: configObj.smtp_username?.substring(0, 10) + '***',
      smtp_password: configObj.smtp_password ? '***' : 'NOT SET',
      smtp_from_email: configObj.smtp_from_email,
      smtp_from_name: configObj.smtp_from_name
    });

    // Test validation
    const isValid = !!(
      configObj.smtp_host &&
      configObj.smtp_port &&
      configObj.smtp_username &&
      configObj.smtp_password &&
      configObj.smtp_from_email
    );

    console.log(`📊 Configuration validation: ${isValid ? '✅ VALID' : '❌ INCOMPLETE'}`);

    if (!isValid) {
      const missing = [];
      if (!configObj.smtp_host) missing.push('smtp_host');
      if (!configObj.smtp_port) missing.push('smtp_port');
      if (!configObj.smtp_username) missing.push('smtp_username');
      if (!configObj.smtp_password) missing.push('smtp_password');
      if (!configObj.smtp_from_email) missing.push('smtp_from_email');
      console.log(`⚠️ Missing: ${missing.join(', ')}`);
    }

  } catch (error) {
    console.error('💥 Error:', error);
  }
};

testEmailConfigService();
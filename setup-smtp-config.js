#!/usr/bin/env node

/**
 * Setup SMTP Configuration in app_config table
 * This script creates the proper SMTP configuration that the API endpoint expects
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Make sure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupSMTPConfig() {
  console.log('🔧 Setting up SMTP configuration in app_config table...');

  try {
    // Get Gmail credentials from environment
    const gmailUsername = process.env.GMAIL_USERNAME;
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUsername || !gmailAppPassword) {
      console.error('❌ Missing Gmail credentials in .env file');
      console.error('Please ensure GMAIL_USERNAME and GMAIL_APP_PASSWORD are set');
      return false;
    }

    console.log(`📧 Setting up SMTP for: ${gmailUsername}`);

    // Delete existing SMTP configuration keys first
    const smtpKeys = [
      'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username',
      'smtp_password', 'smtp_from_email', 'smtp_from_name'
    ];

    console.log('🧹 Cleaning up existing SMTP configuration...');
    for (const key of smtpKeys) {
      await supabase
        .from('app_config')
        .delete()
        .eq('key', key);
    }

    // SMTP Configuration that matches the API endpoint expectations
    const smtpConfigs = [
      {
        key: 'smtp_host',
        value: 'smtp.gmail.com',
        category: 'email',
        data_type: 'string',
        description: 'SMTP Host for Gmail',
        is_public: false
      },
      {
        key: 'smtp_port',
        value: '587',
        category: 'email',
        data_type: 'string',
        description: 'SMTP Port (587 for TLS)',
        is_public: false
      },
      {
        key: 'smtp_secure',
        value: 'false', // false for TLS (587), true for SSL (465)
        category: 'email',
        data_type: 'string',
        description: 'SMTP Security (false for TLS, true for SSL)',
        is_public: false
      },
      {
        key: 'smtp_username',
        value: gmailUsername,
        category: 'email',
        data_type: 'string',
        description: 'SMTP Username (Gmail email)',
        is_public: false
      },
      {
        key: 'smtp_password',
        value: gmailAppPassword,
        category: 'email',
        data_type: 'string',
        description: 'SMTP Password (Gmail App Password)',
        is_public: false
      },
      {
        key: 'smtp_from_email',
        value: gmailUsername,
        category: 'email',
        data_type: 'string',
        description: 'From Email Address',
        is_public: false
      },
      {
        key: 'smtp_from_name',
        value: 'HR Team - Kiên Thành Tín',
        category: 'email',
        data_type: 'string',
        description: 'From Name displayed in emails',
        is_public: false
      }
    ];

    console.log('📝 Creating SMTP configuration entries...');

    // Insert each configuration
    for (const config of smtpConfigs) {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          ...config,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'key'
        });

      if (error) {
        console.error(`❌ Error creating ${config.key}:`, error);
        return false;
      } else {
        console.log(`✅ Created: ${config.key}`);
      }
    }

    // Verify the configuration
    console.log('🔍 Verifying configuration...');
    const { data: verifyData, error: verifyError } = await supabase
      .from('app_config')
      .select('*')
      .in('key', smtpKeys);

    if (verifyError) {
      console.error('❌ Error verifying configuration:', verifyError);
      return false;
    }

    console.log('✅ SMTP Configuration created successfully!');
    console.log('📋 Configuration summary:');

    const configObj = {};
    verifyData.forEach(item => {
      configObj[item.key] = item.key === 'smtp_password' ? '***HIDDEN***' : item.value;
    });

    console.table(configObj);

    return true;
  } catch (error) {
    console.error('❌ Error setting up SMTP configuration:', error);
    return false;
  }
}

async function testConfiguration() {
  console.log('🧪 Testing email configuration...');

  try {
    // This would test the actual email sending
    // For now, just verify we can read the config
    const { data, error } = await supabase
      .from('app_config')
      .select('*')
      .in('key', [
        'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username',
        'smtp_password', 'smtp_from_email', 'smtp_from_name'
      ]);

    if (error) {
      console.error('❌ Configuration test failed:', error);
      return false;
    }

    if (!data || data.length === 0) {
      console.error('❌ No SMTP configuration found');
      return false;
    }

    console.log(`✅ Configuration test passed! Found ${data.length} SMTP settings`);
    return true;
  } catch (error) {
    console.error('❌ Configuration test error:', error);
    return false;
  }
}

async function main() {
  console.log('🎯 SMTP Configuration Setup Script');
  console.log('==========================================');

  const setupSuccess = await setupSMTPConfig();

  if (!setupSuccess) {
    console.error('\n❌ SMTP setup failed!');
    process.exit(1);
  }

  const testSuccess = await testConfiguration();

  if (!testSuccess) {
    console.warn('\n⚠️ Configuration test failed, but setup may still work');
  }

  console.log('\n🎉 SMTP Configuration setup completed!');
  console.log('\n📋 Next steps:');
  console.log('1. Test email sending from the application');
  console.log('2. Try the email compose feature');
  console.log('3. Check that emails are being sent successfully');
  console.log('\n💡 The API endpoint (/api/email) will now use the database configuration');
}

// Run the script
main().catch(error => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});
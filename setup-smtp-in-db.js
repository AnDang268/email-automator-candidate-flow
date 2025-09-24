#!/usr/bin/env node

/**
 * Setup SMTP Configuration in app_config table
 * This adds the Gmail SMTP settings directly to the database
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupSMTPInDatabase() {
  console.log('🔧 Setting up SMTP configuration in app_config table...');
  console.log('Using Gmail credentials from .env file');

  try {
    // Get Gmail credentials from environment
    const gmailUsername = process.env.GMAIL_USERNAME || 'it@kienthanhtin.com';
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD || 'dywf pumi yofk tpbv';

    console.log(`📧 Setting up SMTP for: ${gmailUsername}`);

    // SMTP Configuration entries for app_config table
    const smtpConfigs = [
      {
        key: 'smtp_host',
        value: 'smtp.gmail.com',
        category: 'email',
        data_type: 'string',
        description: 'Gmail SMTP Server Host',
        is_public: false,
        is_active: true,
        is_encrypted: false
      },
      {
        key: 'smtp_port',
        value: '587',
        category: 'email',
        data_type: 'string',
        description: 'Gmail SMTP Port (587 for TLS)',
        is_public: false,
        is_active: true,
        is_encrypted: false
      },
      {
        key: 'smtp_secure',
        value: 'false',
        category: 'email',
        data_type: 'string',
        description: 'SMTP Security (false for TLS, true for SSL)',
        is_public: false,
        is_active: true,
        is_encrypted: false
      },
      {
        key: 'smtp_username',
        value: gmailUsername,
        category: 'email',
        data_type: 'string',
        description: 'Gmail SMTP Username (Email Address)',
        is_public: false,
        is_active: true,
        is_encrypted: false
      },
      {
        key: 'smtp_password',
        value: gmailAppPassword,
        category: 'email',
        data_type: 'string',
        description: 'Gmail App Password for SMTP Authentication',
        is_public: false,
        is_active: true,
        is_encrypted: true  // Mark as encrypted for security
      },
      {
        key: 'smtp_from_email',
        value: gmailUsername,
        category: 'email',
        data_type: 'string',
        description: 'From Email Address for outgoing emails',
        is_public: false,
        is_active: true,
        is_encrypted: false
      },
      {
        key: 'smtp_from_name',
        value: 'HR Team - Kiên Thành Tín',
        category: 'email',
        data_type: 'string',
        description: 'From Name displayed in emails',
        is_public: false,
        is_active: true,
        is_encrypted: false
      }
    ];

    console.log('📝 Creating SMTP configuration entries...');

    // Insert each configuration with timestamp
    for (const config of smtpConfigs) {
      const configWithTimestamp = {
        ...config,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      console.log(`   ⚙️  Creating: ${config.key}`);

      const { error } = await supabase
        .from('app_config')
        .upsert(configWithTimestamp, {
          onConflict: 'key'
        });

      if (error) {
        console.error(`❌ Error creating ${config.key}:`, error);
        return false;
      } else {
        console.log(`   ✅ Success: ${config.key}`);
      }
    }

    console.log('\n🎉 SMTP Configuration Setup Complete!');

    // Verify the configuration
    console.log('\n🔍 Verifying configuration...');
    const { data: verifyData, error: verifyError } = await supabase
      .from('app_config')
      .select('key, value, category, is_active')
      .eq('category', 'email')
      .order('key');

    if (verifyError) {
      console.error('❌ Error verifying configuration:', verifyError);
      return false;
    }

    console.log('✅ SMTP Configuration in database:');
    console.log('==========================================');

    verifyData.forEach(config => {
      const value = config.key === 'smtp_password' ? '***HIDDEN***' : config.value;
      console.log(`📧 ${config.key}: ${value} (Active: ${config.is_active})`);
    });

    return true;
  } catch (error) {
    console.error('❌ Error setting up SMTP configuration:', error);
    return false;
  }
}

async function testDatabaseConfig() {
  console.log('\n🧪 Testing database SMTP configuration...');

  try {
    // Test reading the config like the API does
    const { data, error } = await supabase
      .from('app_config')
      .select('*')
      .in('key', [
        'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username',
        'smtp_password', 'smtp_from_email', 'smtp_from_name'
      ]);

    if (error) {
      console.error('❌ Database read test failed:', error);
      return false;
    }

    if (!data || data.length === 0) {
      console.error('❌ No SMTP config found in database');
      return false;
    }

    console.log(`✅ Database read test passed! Found ${data.length} SMTP settings`);

    // Convert to object like the API does
    const configObj = {};
    data.forEach(item => {
      configObj[item.key] = item.value;
    });

    // Verify all required fields are present
    const requiredFields = ['smtp_host', 'smtp_port', 'smtp_username', 'smtp_password', 'smtp_from_email'];
    const missingFields = requiredFields.filter(field => !configObj[field]);

    if (missingFields.length === 0) {
      console.log('✅ All required SMTP fields present');
      console.log('📧 Database SMTP config is ready for use!');
      return true;
    } else {
      console.error('❌ Missing required fields:', missingFields);
      return false;
    }
  } catch (error) {
    console.error('❌ Database test error:', error);
    return false;
  }
}

async function main() {
  console.log('🎯 SMTP Database Configuration Setup');
  console.log('==========================================');

  const setupSuccess = await setupSMTPInDatabase();

  if (!setupSuccess) {
    console.error('\n❌ SMTP database setup failed!');
    process.exit(1);
  }

  const testSuccess = await testDatabaseConfig();

  if (testSuccess) {
    console.log('\n🎉 SUCCESS: SMTP Configuration Ready!');
    console.log('\n📋 What happened:');
    console.log('✅ Added Gmail SMTP settings to app_config table');
    console.log('✅ Email API will now use database config instead of .env');
    console.log('✅ No more "SMTP configuration not found" errors');
    console.log('\n💡 Next steps:');
    console.log('1. Test email sending from the application');
    console.log('2. Email system will prioritize database config over .env');
    console.log('3. Environment variables serve as backup fallback');
  } else {
    console.warn('\n⚠️  Setup completed but verification failed');
  }
}

main().catch(error => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});
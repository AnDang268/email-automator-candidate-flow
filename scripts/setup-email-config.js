#!/usr/bin/env node

/**
 * Setup Email Configuration Script
 * Creates a default email configuration for the HR system
 */

import { createClient } from '@supabase/supabase-js';

// Read environment variables or use defaults
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://nrfbextwuxquhxrcbckg.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5yZmJleHR3dXhxdWh4cmNiY2tnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mjg4NDc3NzQsImV4cCI6MjA0NDQyMzc3NH0.TQYPHmzs7H8nJm17FPMhDvxFm5f4-NDbwjfb8Fbt-uo';

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupEmailConfig() {
  try {
    console.log('🔧 Setting up email configuration...');

    // Create a default email configuration
    const emailConfig = {
      key: 'email.config.default',
      value: JSON.stringify({
        config_name: 'Default Gmail',
        email_method: 'DIRECT',
        smtp_host: 'smtp.gmail.com',
        smtp_port: 587,
        smtp_username: 'it@kienthanhtin.com',
        smtp_from_email: 'it@kienthanhtin.com',
        smtp_from_name: 'HR System - Kiên Thành Tín',
        smtp_use_tls: true,
        smtp_use_ssl: false,
        max_emails_per_hour: 100,
        max_emails_per_day: 500,
        support_html: true,
        support_plaintext: true,
        description: 'Default Gmail configuration for HR system',
        is_active: true
      }),
      category: 'email',
      data_type: 'json',
      description: 'Default email configuration for HR system',
      is_encrypted: false,
      is_public: false,
      is_active: true
    };

    // Insert or update the configuration
    const { data, error } = await supabase
      .from('app_config')
      .upsert(emailConfig, {
        onConflict: 'key',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (error) {
      console.error('❌ Error creating email config:', error);
      return;
    }

    console.log('✅ Email configuration created successfully:', emailConfig.key);

    // Also create the password entry (encrypted)
    const passwordConfig = {
      key: 'email.config.default.password',
      encrypted_value: 'dywf pumi yofk tpbv', // This should be encrypted in production
      category: 'email',
      data_type: 'string',
      description: 'SMTP password for default email configuration',
      is_encrypted: true,
      is_public: false,
      is_active: true
    };

    const { data: passwordData, error: passwordError } = await supabase
      .from('app_config')
      .upsert(passwordConfig, {
        onConflict: 'key',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (passwordError) {
      console.error('❌ Error creating password config:', passwordError);
    } else {
      console.log('✅ Email password configuration created successfully');
    }

    // Test that we can retrieve the config
    console.log('🔍 Testing configuration retrieval...');

    const { data: testData, error: testError } = await supabase
      .from('app_config')
      .select('*')
      .eq('key', 'email.config.default')
      .single();

    if (testError) {
      console.error('❌ Error testing config retrieval:', testError);
    } else {
      console.log('✅ Configuration retrieved successfully:', {
        key: testData.key,
        hasValue: !!testData.value,
        category: testData.category,
        isActive: testData.is_active
      });
    }

    console.log('🎉 Email configuration setup completed!');
    console.log('\nNext steps:');
    console.log('1. Test email sending from the application');
    console.log('2. Update status of a candidate to trigger automatic email');
    console.log('3. Check email logs in the application');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

setupEmailConfig();
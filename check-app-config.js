/**
 * Check app_config for duplicate configurations
 */

import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = 'https://dddsbxlpjpejuvwklyec.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkZHNieGxwanBlanV2d2tseWVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjQ3OTc0MzcsImV4cCI6MjA0MDM3MzQzN30.FsWJUw_p5KnfMLd4hL_fCMGZOY2eenKOqfH5n5S8mcc';
const supabase = createClient(supabaseUrl, supabaseKey);

const checkAppConfig = async () => {
  console.log('🔍 Checking app_config for duplicates and conflicts...\n');

  try {
    // Get all app_config data
    const { data: allConfigs, error } = await supabase
      .from('app_config')
      .select('*')
      .order('key');

    if (error) {
      console.error('❌ Database error:', error);
      return;
    }

    if (!allConfigs || allConfigs.length === 0) {
      console.log('⚠️ No data found in app_config table');
      return;
    }

    console.log(`📊 Total configs found: ${allConfigs.length}\n`);

    // Group by category
    const categories = {};
    allConfigs.forEach(config => {
      const category = config.category || 'uncategorized';
      if (!categories[category]) {
        categories[category] = [];
      }
      categories[category].push(config);
    });

    // Show configs by category
    Object.keys(categories).forEach(category => {
      console.log(`📁 Category: ${category.toUpperCase()}`);
      categories[category].forEach(config => {
        const value = config.value?.substring(0, 50) + (config.value?.length > 50 ? '...' : '');
        console.log(`  • ${config.key}: ${value}`);
      });
      console.log('');
    });

    // Check for email-related duplicates
    console.log('🔍 CHECKING EMAIL CONFIGURATIONS:\n');

    const emailConfigs = allConfigs.filter(config =>
      config.key.includes('email') ||
      config.key.includes('smtp') ||
      config.category === 'email'
    );

    if (emailConfigs.length === 0) {
      console.log('⚠️ No email configurations found!');
      return;
    }

    console.log('📧 Email-related configurations:');
    emailConfigs.forEach(config => {
      const value = config.key.includes('password') ? '***' : config.value;
      console.log(`  • ${config.key}: ${value}`);
    });

    // Check for SMTP configs specifically
    console.log('\n🔍 SMTP Configuration Analysis:');
    const smtpKeys = ['smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name'];
    const foundSmtp = {};

    smtpKeys.forEach(key => {
      const config = allConfigs.find(c => c.key === key);
      if (config) {
        foundSmtp[key] = config.value;
        console.log(`  ✅ ${key}: ${key.includes('password') ? '***' : config.value}`);
      } else {
        console.log(`  ❌ ${key}: NOT FOUND`);
      }
    });

    // Check for complex email configs (old system)
    console.log('\n🔍 Complex Email Configs (Old System):');
    const complexConfigs = allConfigs.filter(config => config.key.startsWith('email.config.'));
    if (complexConfigs.length > 0) {
      console.log('⚠️ Found old complex email configurations:');
      complexConfigs.forEach(config => {
        console.log(`  • ${config.key}`);
      });
      console.log('\n🚨 RECOMMENDATION: Remove these old configs to avoid conflicts!');
    } else {
      console.log('✅ No old complex email configs found');
    }

    // Check for potential duplicates
    console.log('\n🔍 Checking for potential conflicts:');
    const keyCount = {};
    allConfigs.forEach(config => {
      keyCount[config.key] = (keyCount[config.key] || 0) + 1;
    });

    const duplicates = Object.keys(keyCount).filter(key => keyCount[key] > 1);
    if (duplicates.length > 0) {
      console.log('🚨 DUPLICATE KEYS FOUND:');
      duplicates.forEach(key => {
        console.log(`  • ${key}: ${keyCount[key]} times`);
      });
    } else {
      console.log('✅ No duplicate keys found');
    }

    // Summary
    console.log('\n📋 SUMMARY:');
    console.log(`• Total configs: ${allConfigs.length}`);
    console.log(`• Email configs: ${emailConfigs.length}`);
    console.log(`• SMTP configs: ${Object.keys(foundSmtp).length}/7`);
    console.log(`• Complex configs: ${complexConfigs.length}`);
    console.log(`• Duplicates: ${duplicates.length}`);

  } catch (error) {
    console.error('💥 Error:', error);
  }
};

checkAppConfig();
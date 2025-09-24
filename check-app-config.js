#!/usr/bin/env node

/**
 * Check what configurations exist in app_config table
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

async function checkAppConfig() {
  try {
    console.log('🔍 Checking app_config table contents...');
    console.log('==========================================');

    // Get all configurations from app_config
    const { data, error } = await supabase
      .from('app_config')
      .select('*')
      .order('category, key');

    if (error) {
      console.error('❌ Error reading app_config:', error);
      return;
    }

    if (!data || data.length === 0) {
      console.log('⚠️ No configurations found in app_config table');
      return;
    }

    console.log(`✅ Found ${data.length} configurations in app_config table:`);
    console.log('');

    // Group by category
    const configsByCategory = {};
    data.forEach(config => {
      const category = config.category || 'uncategorized';
      if (!configsByCategory[category]) {
        configsByCategory[category] = [];
      }
      configsByCategory[category].push(config);
    });

    // Display by category
    Object.keys(configsByCategory).forEach(category => {
      console.log(`📂 ${category.toUpperCase()}:`);
      configsByCategory[category].forEach(config => {
        const value = config.key.toLowerCase().includes('password') || config.key.toLowerCase().includes('secret')
          ? '***HIDDEN***'
          : config.value || config.encrypted_value || 'NULL';

        console.log(`   ${config.key}: ${value}`);
        if (config.description) {
          console.log(`     📝 ${config.description}`);
        }
        console.log(`     🔒 Public: ${config.is_public}, Active: ${config.is_active}`);
        console.log('');
      });
    });

    // Specifically check for SMTP configuration
    console.log('📧 SMTP Configuration Check:');
    console.log('==========================================');

    const smtpKeys = [
      'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username',
      'smtp_password', 'smtp_from_email', 'smtp_from_name'
    ];

    const smtpConfigs = data.filter(config => smtpKeys.includes(config.key));

    if (smtpConfigs.length > 0) {
      console.log(`✅ Found ${smtpConfigs.length} SMTP configurations:`);
      smtpConfigs.forEach(config => {
        const value = config.key === 'smtp_password' ? '***HIDDEN***' : config.value;
        console.log(`   ${config.key}: ${value}`);
      });

      console.log('');
      console.log('🔍 Missing SMTP keys:');
      const existingKeys = smtpConfigs.map(c => c.key);
      const missingKeys = smtpKeys.filter(key => !existingKeys.includes(key));

      if (missingKeys.length === 0) {
        console.log('   ✅ All SMTP keys present!');
      } else {
        missingKeys.forEach(key => {
          console.log(`   ❌ Missing: ${key}`);
        });
      }
    } else {
      console.log('❌ No SMTP configurations found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

async function main() {
  console.log('🎯 App Config Checker');
  console.log('Supabase URL:', supabaseUrl);
  console.log('');

  await checkAppConfig();
}

main().catch(error => {
  console.error('❌ Script failed:', error);
});
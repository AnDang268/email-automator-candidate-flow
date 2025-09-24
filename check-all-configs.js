#!/usr/bin/env node

/**
 * Check all email-related configurations in database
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

async function checkTable(tableName) {
  try {
    console.log(`\n🔍 Checking table: ${tableName}`);
    console.log('==========================================');

    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .limit(10);

    if (error) {
      console.log(`❌ Error accessing table ${tableName}:`, error.message);
      return null;
    }

    if (!data || data.length === 0) {
      console.log(`⚠️ Table ${tableName} is empty`);
      return [];
    }

    console.log(`✅ Found ${data.length} records in ${tableName}:`);

    // Show first few records with limited info
    data.forEach((record, index) => {
      console.log(`\n📄 Record ${index + 1}:`);
      Object.keys(record).forEach(key => {
        let value = record[key];

        // Hide sensitive values
        if (key.toLowerCase().includes('password') ||
            key.toLowerCase().includes('secret') ||
            key.toLowerCase().includes('key')) {
          value = value ? '***HIDDEN***' : null;
        }

        // Truncate long values
        if (typeof value === 'string' && value.length > 100) {
          value = value.substring(0, 100) + '...';
        }

        console.log(`   ${key}: ${value}`);
      });
    });

    return data;
  } catch (error) {
    console.log(`❌ Cannot access table ${tableName}:`, error.message);
    return null;
  }
}

async function main() {
  console.log('🎯 Database Configuration Checker');
  console.log('Supabase URL:', supabaseUrl);

  // Check common configuration tables
  const tablesToCheck = [
    'app_config',
    'email_configs',
    'email_config',
    'smtp_config',
    'configurations',
    'settings',
    'system_config'
  ];

  for (const table of tablesToCheck) {
    await checkTable(table);
  }

  // Check for any email-related data
  console.log('\n📧 Looking for email templates...');
  await checkTable('email_templates');

  console.log('\n📧 Looking for email logs...');
  await checkTable('email_logs');
}

main().catch(error => {
  console.error('❌ Script failed:', error);
});
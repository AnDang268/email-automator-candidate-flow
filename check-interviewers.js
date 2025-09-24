#!/usr/bin/env node

/**
 * Check interviewer-related tables and views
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
    console.log(`\n🔍 Checking: ${tableName}`);
    console.log('==========================================');

    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .limit(3);

    if (error) {
      console.log(`❌ Error: ${error.message}`);
      return false;
    }

    console.log(`✅ Table/View exists with ${data.length} records (showing first 3):`);

    if (data.length > 0) {
      console.log('🔧 Available columns:', Object.keys(data[0]).join(', '));

      data.forEach((record, index) => {
        console.log(`\n📄 Record ${index + 1}:`);
        Object.keys(record).forEach(key => {
          let value = record[key];
          if (typeof value === 'string' && value.length > 100) {
            value = value.substring(0, 100) + '...';
          }
          console.log(`   ${key}: ${value}`);
        });
      });
    }

    return true;
  } catch (error) {
    console.log(`❌ Cannot access: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log('🎯 Interviewer Tables/Views Checker');
  console.log('Supabase URL:', supabaseUrl);

  // Check different possibilities
  const tablesToCheck = [
    'v_interviewers',
    'company_contacts',
    'interviewers',
    'users',
    'profiles',
    'user_profiles'
  ];

  for (const table of tablesToCheck) {
    await checkTable(table);
  }

  // Try to find any table with interview-related columns
  console.log('\n🔍 Looking for tables with interviewer-related columns...');

  const possibleTables = ['positions', 'candidates', 'interviews'];
  for (const table of possibleTables) {
    await checkTable(table);
  }
}

main().catch(error => {
  console.error('❌ Script failed:', error);
});
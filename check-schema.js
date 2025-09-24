#!/usr/bin/env node

/**
 * Check schema of company_contacts table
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

async function checkTableSchema(tableName) {
  try {
    console.log(`🔍 Checking schema for: ${tableName}`);
    console.log('==========================================');

    // Try to insert empty record to see what columns are expected
    const { data, error } = await supabase
      .from(tableName)
      .insert({})
      .select();

    console.log('❌ Expected error for empty insert:', error?.message);

    // Try to get any existing record to see structure
    const { data: existingData, error: selectError } = await supabase
      .from(tableName)
      .select('*')
      .limit(1);

    if (selectError) {
      console.error('❌ Select error:', selectError);
      return;
    }

    if (existingData && existingData.length > 0) {
      console.log('✅ Found existing record with columns:');
      console.log(Object.keys(existingData[0]));
    } else {
      console.log('⚠️  No existing records found');
    }

    // Try to describe table using information_schema equivalent
    // This won't work directly but we can try different approaches

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

async function tryMinimalInsert() {
  console.log('\n🧪 Trying minimal insert to discover required fields...');

  const minimalData = {
    full_name: 'Test User',
    email: 'test@kienthanhtin.com',
    can_be_interviewer: true,
    is_active: true
  };

  const { data, error } = await supabase
    .from('company_contacts')
    .insert(minimalData)
    .select();

  if (error) {
    console.log('❌ Minimal insert error:', error.message);
    console.log('📋 This tells us what columns might be missing or have constraints');
  } else {
    console.log('✅ Minimal insert successful!');
    console.log('📄 Created record:', data[0]);

    // Clean up
    if (data[0]?.id) {
      await supabase.from('company_contacts').delete().eq('id', data[0].id);
      console.log('🧹 Cleaned up test record');
    }
  }
}

async function main() {
  console.log('🎯 Table Schema Checker');

  await checkTableSchema('company_contacts');
  await tryMinimalInsert();
}

main().catch(error => {
  console.error('❌ Script failed:', error);
});
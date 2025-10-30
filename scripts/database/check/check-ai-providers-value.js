#!/usr/bin/env node

/**
 * Check actual value of ai_providers_list
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkValue() {
  console.log('🔍 Checking ai_providers_list value...\n');

  const { data, error } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ai_providers_list')
    .maybeSingle();

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  if (!data) {
    console.log('⚠️ No ai_providers_list found in database');
    return;
  }

  console.log('✅ Found ai_providers_list:');
  console.log('Key:', data.key);
  console.log('Category:', data.category);
  console.log('Data Type:', data.data_type);
  console.log('Value Type:', typeof data.value);
  console.log('Value:', JSON.stringify(data.value, null, 2));
  console.log('\nIs Array?', Array.isArray(data.value));
  console.log('Length:', Array.isArray(data.value) ? data.value.length : 'N/A');
}

checkValue();

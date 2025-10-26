#!/usr/bin/env node

/**
 * 🔑 ADD SERVICE ROLE KEY TO APP_CONFIG
 * 
 * Add service_role key to app_config table for centralized management
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

if (!supabaseUrl) {
  console.error('❌ Missing VITE_SUPABASE_URL environment variable');
  process.exit(1);
}

// Use service_role key to bypass RLS
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function addServiceRoleKeyToConfig() {
  console.log('🔑 ADDING SERVICE ROLE KEY TO APP_CONFIG...');
  console.log('===========================================');
  
  try {
    // Check if already exists
    const { data: existing } = await supabase
      .from('app_config')
      .select('key, value')
      .eq('key', 'supabase.service_role_key')
      .maybeSingle();

    if (existing) {
      console.log('⚠️ Service role key already exists in app_config');
      console.log('Current value:', existing.value ? '***HIDDEN***' : 'NULL');
      
      // Update existing
      const { error } = await supabase
        .from('app_config')
        .update({
          value: serviceRoleKey,
          description: 'Supabase service role key for admin operations and bypassing RLS',
          updated_at: new Date().toISOString()
        })
        .eq('key', 'supabase.service_role_key');

      if (error) {
        console.error('❌ Failed to update service role key:', error);
        return;
      }

      console.log('✅ Service role key updated successfully');
    } else {
      // Insert new
      const { error } = await supabase
        .from('app_config')
        .insert({
          key: 'supabase.service_role_key',
          value: serviceRoleKey,
          description: 'Supabase service role key for admin operations and bypassing RLS',
          category: 'supabase',
          data_type: 'string',
          is_encrypted: true,
          is_public: false,
          is_active: true
        });

      if (error) {
        console.error('❌ Failed to insert service role key:', error);
        return;
      }

      console.log('✅ Service role key added successfully');
    }

    console.log('');
    console.log('🎯 NEXT STEPS:');
    console.log('1. Update AIAdminService to read service_role key from app_config');
    console.log('2. Remove hardcoded service_role key from code');
    console.log('3. Test AI config access via centralized service_role key');

  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

// Run setup
addServiceRoleKeyToConfig();
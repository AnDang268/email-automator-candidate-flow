/**
 * Debug script để kiểm tra interviewer data loading
 */

import { createClient } from '@supabase/supabase-js';

// Supabase config from .env file
const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugInterviewers() {
  console.log('🔍 Starting interviewer debug...');

  try {
    // 1. Check if company_contacts table exists and has data
    console.log('\n1. Checking company_contacts table...');
    const { data: allContacts, error: allContactsError } = await supabase
      .from('company_contacts')
      .select('*')
      .limit(5);

    if (allContactsError) {
      console.error('❌ Error querying company_contacts:', allContactsError);
    } else {
      console.log('✅ company_contacts found:', allContacts?.length || 0, 'records');
      if (allContacts && allContacts.length > 0) {
        console.log('📋 Sample record:', allContacts[0]);
        console.log('🔍 Available columns:', Object.keys(allContacts[0]));
      }
    }

    // 2. Check for interviewers specifically
    console.log('\n2. Checking for potential interviewers...');
    const { data: interviewers, error: interviewersError } = await supabase
      .from('company_contacts')
      .select('*')
      .eq('can_be_interviewer', true);

    if (interviewersError) {
      console.error('❌ Error querying interviewers:', interviewersError);
    } else {
      console.log('✅ Interviewers found:', interviewers?.length || 0, 'records');
    }

    // 3. Check if v_interviewers view exists
    console.log('\n3. Checking v_interviewers view...');
    const { data: viewData, error: viewError } = await supabase
      .from('v_interviewers')
      .select('*')
      .limit(5);

    if (viewError) {
      console.error('❌ v_interviewers view error:', viewError);
    } else {
      console.log('✅ v_interviewers view found:', viewData?.length || 0, 'records');
    }

    // 4. Check table structure
    console.log('\n4. Analyzing table schema...');
    const { data: schema, error: schemaError } = await supabase
      .from('company_contacts')
      .select('*')
      .limit(1);

    if (!schemaError && schema && schema.length > 0) {
      const columns = Object.keys(schema[0]);
      console.log('📊 company_contacts columns:', columns);

      // Check for required interviewer fields
      const requiredFields = ['can_be_interviewer', 'is_active', 'full_name', 'position', 'email'];
      const missingFields = requiredFields.filter(field => !columns.includes(field));

      if (missingFields.length > 0) {
        console.warn('⚠️ Missing required fields:', missingFields);
      } else {
        console.log('✅ All required fields present');
      }
    }

  } catch (error) {
    console.error('💥 Debug script failed:', error);
  }
}

// Run the debug
debugInterviewers();
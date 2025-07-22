// Test script to verify RLS policies and authentication
// Run this in the browser console when deployed to test functionality

import { supabase } from '@/integrations/supabase/client';
import { SupabaseDebug } from '@/utils/debugSupabase';

export async function testRLSImplementation() {
  console.log('🧪 Starting RLS Implementation Test...');
  
  try {
    // Test 1: Connection Test
    console.log('\n📡 Test 1: Testing Supabase Connection...');
    await SupabaseDebug.testConnection();
    
    // Test 2: Authentication Test
    console.log('\n🔐 Test 2: Testing Authentication...');
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('❌ Auth Test Failed:', authError);
      return false;
    }
    
    if (!user) {
      console.log('⚠️  No authenticated user - login required for full test');
      return false;
    }
    
    console.log('✅ User authenticated:', user.email);
    
    // Test 3: RLS Policies Test
    console.log('\n🛡️  Test 3: Testing RLS Policies...');
    await SupabaseDebug.testRLSPolicies();
    
    // Test 4: CRUD Operations Test
    console.log('\n📝 Test 4: Testing CRUD Operations...');
    
    // Test SELECT on candidates
    const { data: candidates, error: candidatesError } = await supabase
      .from('candidates')
      .select('*')
      .limit(5);
      
    if (candidatesError) {
      console.error('❌ Candidates SELECT failed:', candidatesError);
    } else {
      console.log('✅ Candidates SELECT successful:', candidates?.length || 0, 'records');
    }
    
    // Test SELECT on applications
    const { data: applications, error: applicationsError } = await supabase
      .from('applications')
      .select('*')
      .limit(5);
      
    if (applicationsError) {
      console.error('❌ Applications SELECT failed:', applicationsError);
    } else {
      console.log('✅ Applications SELECT successful:', applications?.length || 0, 'records');
    }
    
    // Test INSERT on candidates (with rollback)
    const testCandidate = {
      full_name: 'Test User RLS',
      email: 'test-rls@example.com',
      source: 'RLS_TEST'
    };
    
    const { data: newCandidate, error: insertError } = await supabase
      .from('candidates')
      .insert(testCandidate)
      .select()
      .single();
      
    if (insertError) {
      console.error('❌ Candidate INSERT failed:', insertError);
    } else {
      console.log('✅ Candidate INSERT successful:', newCandidate.id);
      
      // Clean up test data
      const { error: deleteError } = await supabase
        .from('candidates')
        .delete()
        .eq('id', newCandidate.id);
        
      if (deleteError) {
        console.error('⚠️  Test cleanup failed:', deleteError);
      } else {
        console.log('✅ Test data cleaned up');
      }
    }
    
    // Test 5: Service Layer Test
    console.log('\n🔧 Test 5: Testing Service Layer...');
    try {
      const { CandidateService } = await import('@/services/candidateService');
      const candidatesFromService = await CandidateService.getCandidatesWithApplications();
      console.log('✅ CandidateService.getCandidatesWithApplications() successful:', candidatesFromService.length, 'candidates');
    } catch (serviceError) {
      console.error('❌ Service layer test failed:', serviceError);
    }
    
    console.log('\n🎉 RLS Implementation Test Complete!');
    return true;
    
  } catch (error) {
    console.error('❌ Test failed with error:', error);
    return false;
  }
}

// Manual test commands for browser console:
/*
// 1. Test connection
await SupabaseDebug.testConnection();

// 2. Test auth state
await SupabaseDebug.logAuthState();

// 3. Test RLS policies
await SupabaseDebug.testRLSPolicies();

// 4. Run full test suite
await testRLSImplementation();
*/
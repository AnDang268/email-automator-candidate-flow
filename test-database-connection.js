// Test database connection and check RPC functions
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://udfrjrbjolhxsyaxjgjz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVkZnJqcmJqb2xoeHN5YXhqZ2p6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzYyMDY0MjAsImV4cCI6MjA1MTc4MjQyMH0.YPMoVIYR5oVqK6wf9lx0WCaX9Y5bLJN72bRF4AYVBrY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testDatabase() {
  console.log('🔍 Testing database connection...');
  
  try {
    // Test basic connection
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, role, role_code')
      .limit(2);
    
    if (profileError) {
      console.error('❌ Profile query error:', profileError);
      return;
    }
    
    console.log('✅ Database connection successful');
    console.log('👤 Sample profiles:', profiles);
    
    // Check if RPC functions exist
    console.log('\n🔧 Testing RPC functions...');
    
    if (profiles && profiles.length > 0) {
      const testUserId = profiles[0].id;
      
      // Test toggle_user_status_safe
      try {
        const { data, error } = await supabase.rpc('toggle_user_status_safe', {
          user_id: testUserId,
          new_status: true
        });
        
        if (error) {
          console.log('❌ toggle_user_status_safe error:', error.message);
        } else {
          console.log('✅ toggle_user_status_safe function exists and works');
        }
      } catch (e) {
        console.log('❌ toggle_user_status_safe function does not exist');
      }
      
      // Test update_user_role_safe
      try {
        const { data, error } = await supabase.rpc('update_user_role_safe', {
          user_id: testUserId,
          new_role: 'user',
          new_role_code: 'user'
        });
        
        if (error) {
          console.log('❌ update_user_role_safe error:', error.message);
        } else {
          console.log('✅ update_user_role_safe function exists and works');
        }
      } catch (e) {
        console.log('❌ update_user_role_safe function does not exist');
      }
    }
    
    // Check hr_action_types table
    console.log('\n📋 Checking hr_action_types table...');
    const { data: actionTypes, error: actionError } = await supabase
      .from('hr_action_types')
      .select('action_type, description');
      
    if (actionError) {
      console.log('❌ hr_action_types table error:', actionError.message);
    } else {
      console.log('✅ hr_action_types table exists:');
      console.log(actionTypes);
    }
    
  } catch (error) {
    console.error('💥 Database test failed:', error);
  }
}

testDatabase();
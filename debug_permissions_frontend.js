/**
 * Frontend Permission Debugger
 *
 * Paste this into browser console (F12) to diagnose why
 * "Email đã lên lịch" tab is not showing.
 *
 * Usage:
 * 1. Open Dashboard page
 * 2. Press F12 → Console tab
 * 3. Paste this entire script
 * 4. Press Enter
 * 5. Read the diagnostic output
 */

(async function debugPermissions() {
  console.log('='.repeat(60));
  console.log('🔍 FRONTEND PERMISSION DEBUGGER');
  console.log('='.repeat(60));
  console.log('');

  // Step 1: Check if user is logged in
  console.log('STEP 1: Check Authentication');
  console.log('-'.repeat(60));

  // Try to access Supabase client (assuming it's available globally or in window)
  let supabaseClient = null;

  if (window.supabase) {
    supabaseClient = window.supabase;
    console.log('✅ Supabase client found (window.supabase)');
  } else if (window.__SUPABASE_CLIENT__) {
    supabaseClient = window.__SUPABASE_CLIENT__;
    console.log('✅ Supabase client found (window.__SUPABASE_CLIENT__)');
  } else {
    console.warn('⚠️ Cannot find Supabase client');
    console.log('Try: import { supabase } from "@/integrations/supabase/client"');
    console.log('');
    console.log('Manual check:');
    console.log('1. Open Application tab in DevTools');
    console.log('2. Check localStorage for "supabase.auth.token"');
    console.log('3. If missing, you need to login');
    return;
  }

  // Get current user
  let user = null;
  try {
    const { data: { user: currentUser } } = await supabaseClient.auth.getUser();
    user = currentUser;

    if (user) {
      console.log('✅ User authenticated:', user.email || user.id);
    } else {
      console.error('❌ No user authenticated - please login first!');
      return;
    }
  } catch (error) {
    console.error('❌ Error getting user:', error.message);
    return;
  }

  console.log('');

  // Step 2: Check user's profile and role
  console.log('STEP 2: Check User Profile');
  console.log('-'.repeat(60));

  let profile = null;
  try {
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('id, email, role_code, full_name, is_active')
      .eq('id', user.id)
      .single();

    if (error) throw error;

    profile = data;
    console.log('✅ Profile loaded:');
    console.log('   Email:', profile.email);
    console.log('   Role:', profile.role_code);
    console.log('   Active:', profile.is_active);

    if (profile.role_code !== 'super_admin') {
      console.warn('⚠️ Warning: User is not super_admin');
      console.log('   Email automation tab is only configured for super_admin by default');
    }
  } catch (error) {
    console.error('❌ Error loading profile:', error.message);
    return;
  }

  console.log('');

  // Step 3: Call RPC to get permissions
  console.log('STEP 3: Load Permissions from Database');
  console.log('-'.repeat(60));

  let permissions = null;
  try {
    const { data, error } = await supabaseClient
      .rpc('get_user_permissions_relational', { p_user_id: user.id });

    if (error) throw error;

    permissions = data;
    console.log('✅ Permissions loaded from database');
    console.log('');
    console.log('Full permissions object:');
    console.log(JSON.stringify(permissions, null, 2));
  } catch (error) {
    console.error('❌ Error loading permissions:', error.message);
    console.error('Details:', error);
    console.log('');
    console.log('💡 This error means the RPC function failed.');
    console.log('   Possible causes:');
    console.log('   1. RPC function get_user_permissions_relational does not exist');
    console.log('   2. Migration has not been run yet');
    console.log('   3. Database connection issue');
    return;
  }

  console.log('');

  // Step 4: Check for email_automation.scheduled.view
  console.log('STEP 4: Check Email Automation Permissions');
  console.log('-'.repeat(60));

  const hasEmailAutomation = permissions?.email_automation;
  const hasScheduled = permissions?.email_automation?.scheduled;
  const canView = permissions?.email_automation?.scheduled?.view;

  if (hasEmailAutomation) {
    console.log('✅ email_automation permissions exist');

    if (hasScheduled) {
      console.log('✅ email_automation.scheduled permissions exist');

      if (canView === true) {
        console.log('✅ email_automation.scheduled.view = true');
        console.log('');
        console.log('🎉 SUCCESS! User has permission to view scheduled emails tab!');
        console.log('');
        console.log('📋 Scheduled email permissions:');
        console.log('   View:', permissions.email_automation.scheduled.view || false);
        console.log('   Add:', permissions.email_automation.scheduled.add || false);
        console.log('   Edit:', permissions.email_automation.scheduled.edit || false);
        console.log('   Delete:', permissions.email_automation.scheduled.delete || false);
      } else {
        console.error('❌ email_automation.scheduled.view = false');
        console.log('');
        console.log('💡 Permission exists but is set to false');
        console.log('   Fix: Grant permission to role in database');
        console.log('   SQL: See debug_scheduled_emails_tab.sql');
      }
    } else {
      console.error('❌ email_automation.scheduled permissions missing');
      console.log('');
      console.log('💡 Module exists but scheduled page missing');
      console.log('   Fix: Run migration 20251127000000_fix_permission_load_save.sql');
    }
  } else {
    console.error('❌ email_automation module not found in permissions');
    console.log('');
    console.log('💡 email_automation module does not exist');
    console.log('   Fix: Run migration 20251127000000_fix_permission_load_save.sql');
  }

  console.log('');

  // Step 5: Check if tab should be visible
  console.log('STEP 5: Tab Visibility Check');
  console.log('-'.repeat(60));

  const tabShouldBeVisible = canView === true;

  if (tabShouldBeVisible) {
    console.log('✅ Tab SHOULD be visible based on permissions');
    console.log('');
    console.log('If tab is NOT visible, likely causes:');
    console.log('1. Frontend cache is stale (old permissions cached)');
    console.log('2. React state not updated after permission change');
    console.log('3. Component not re-rendering');
    console.log('');
    console.log('🔧 Solutions:');
    console.log('1. LOGOUT and LOGIN again (forces fresh permission fetch)');
    console.log('2. Clear cache: Ctrl+Shift+Delete → Clear all');
    console.log('3. Hard refresh: Ctrl+F5');
    console.log('4. Run in console: localStorage.clear(); sessionStorage.clear();');
    console.log('');
    console.log('See CACHE_CLEAR_INSTRUCTIONS.md for detailed steps');
  } else {
    console.log('❌ Tab should NOT be visible (no permission)');
    console.log('');
    console.log('🔧 Solutions:');
    console.log('1. Run migration: 20251127000000_fix_permission_load_save.sql');
    console.log('2. Verify permissions in database:');
    console.log('   SELECT * FROM permissions WHERE path LIKE \'email_automation.scheduled%\';');
    console.log('3. Verify role permissions:');
    console.log('   SELECT * FROM role_permissions WHERE role_id = (SELECT id FROM roles WHERE code = \'super_admin\');');
  }

  console.log('');
  console.log('='.repeat(60));
  console.log('✅ DIAGNOSTIC COMPLETE');
  console.log('='.repeat(60));
  console.log('');
  console.log('Summary:');
  console.log('- User:', profile.email || user.id);
  console.log('- Role:', profile.role_code);
  console.log('- Has email_automation module:', !!hasEmailAutomation);
  console.log('- Has scheduled page:', !!hasScheduled);
  console.log('- Can view:', canView === true);
  console.log('- Tab should show:', tabShouldBeVisible);
  console.log('');

  // Return diagnostic data
  return {
    user: { id: user.id, email: user.email },
    profile,
    permissions,
    diagnostic: {
      hasEmailAutomation: !!hasEmailAutomation,
      hasScheduled: !!hasScheduled,
      canView: canView === true,
      tabShouldBeVisible,
    }
  };
})();

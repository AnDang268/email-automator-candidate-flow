import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Create Supabase client with service role
    const supabaseServiceRole = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Get the authorization header
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No authorization header')
    }

    // Verify the requesting user has admin privileges
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    )

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    )

    if (userError || !user) {
      throw new Error('Invalid authorization token')
    }

    // Check if user is admin
    const { data: profile, error: profileError } = await supabaseServiceRole
      .from('profiles')
      .select('role, email')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      throw new Error('Unable to verify user permissions')
    }

    // Verify admin permissions
    const isAdmin = profile.role === 'admin' || 
                   ['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'].includes(profile.email)

    if (!isAdmin) {
      return new Response(
        JSON.stringify({ success: false, error: 'Access denied: Only administrators can create users' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body
    const { email, password, role = 'user', full_name } = await req.json()

    // Validate input
    if (!email || !password) {
      return new Response(
        JSON.stringify({ success: false, error: 'Email and password are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validate email format using the secure validation function
    const { data: emailValidation, error: validationError } = await supabaseServiceRole
      .rpc('validate_email_secure', { email_address: email })

    if (validationError || !emailValidation) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid email address format' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validate role
    if (!['admin', 'hr_admin', 'hr_staff', 'user'].includes(role)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid role specified' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Log security event
    await supabaseServiceRole.rpc('log_security_event', {
      event_type: 'USER_CREATION_ATTEMPT',
      user_id: user.id,
      event_data: {
        target_email: email,
        target_role: role,
        requesting_user: profile.email
      }
    })

    // Create user with admin API
    const { data: authData, error: authError } = await supabaseServiceRole.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: false,
      user_metadata: {
        full_name: full_name || ''
      }
    })

    if (authError) {
      await supabaseServiceRole.rpc('log_security_event', {
        event_type: 'USER_CREATION_FAILED',
        user_id: user.id,
        event_data: {
          target_email: email,
          error: authError.message,
          requesting_user: profile.email
        }
      })

      return new Response(
        JSON.stringify({ success: false, error: `Failed to create user: ${authError.message}` }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Update user profile with role
    if (authData.user) {
      const { error: profileError } = await supabaseServiceRole
        .from('profiles')
        .update({
          role: role,
          full_name: full_name || '',
          updated_at: new Date().toISOString()
        })
        .eq('id', authData.user.id)

      if (profileError) {
        console.error('Failed to update profile:', profileError)
        // Don't fail the whole operation, just log the issue
      }

      // Log successful creation
      await supabaseServiceRole.rpc('log_security_event', {
        event_type: 'USER_CREATED_SUCCESS',
        user_id: user.id,
        event_data: {
          target_email: email,
          target_role: role,
          target_user_id: authData.user.id,
          requesting_user: profile.email
        }
      })
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'User created successfully',
        user: {
          id: authData.user?.id,
          email: authData.user?.email
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error in admin-create-user:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
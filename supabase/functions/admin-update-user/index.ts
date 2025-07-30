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
        JSON.stringify({ success: false, error: 'Access denied: Only administrators can update users' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body
    const { user_id, email, role, full_name } = await req.json()

    // Validate input
    if (!user_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'User ID is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Get current user data
    const { data: currentProfile, error: currentProfileError } = await supabaseServiceRole
      .from('profiles')
      .select('email, role, full_name')
      .eq('id', user_id)
      .single()

    if (currentProfileError || !currentProfile) {
      return new Response(
        JSON.stringify({ success: false, error: 'User not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Prevent updating the system admin user
    if (currentProfile.email === 'andang0376435133@gmail.com') {
      return new Response(
        JSON.stringify({ success: false, error: 'Cannot modify system administrator account' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validate email if provided
    if (email && email !== currentProfile.email) {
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
    }

    // Validate role if provided
    if (role && !['admin', 'hr_admin', 'hr_staff', 'user'].includes(role)) {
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
      event_type: 'USER_UPDATE_ATTEMPT',
      user_id: user.id,
      event_data: {
        target_user_id: user_id,
        target_email: email || currentProfile.email,
        old_role: currentProfile.role,
        new_role: role || currentProfile.role,
        requesting_user: profile.email
      }
    })

    // Update profile in database
    const updateData: any = {
      updated_at: new Date().toISOString()
    }

    if (full_name !== undefined) updateData.full_name = full_name
    if (role !== undefined) updateData.role = role

    const { error: profileUpdateError } = await supabaseServiceRole
      .from('profiles')
      .update(updateData)
      .eq('id', user_id)

    if (profileUpdateError) {
      await supabaseServiceRole.rpc('log_security_event', {
        event_type: 'USER_UPDATE_FAILED',
        user_id: user.id,
        event_data: {
          target_user_id: user_id,
          error: profileUpdateError.message,
          requesting_user: profile.email
        }
      })

      return new Response(
        JSON.stringify({ success: false, error: `Failed to update profile: ${profileUpdateError.message}` }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Update email in auth if changed
    if (email && email !== currentProfile.email) {
      const { error: emailError } = await supabaseServiceRole.auth.admin.updateUserById(
        user_id,
        { email: email }
      )

      if (emailError) {
        console.error('Email update error:', emailError)
        // Log the error but don't fail the whole operation
        await supabaseServiceRole.rpc('log_security_event', {
          event_type: 'USER_EMAIL_UPDATE_FAILED',
          user_id: user.id,
          event_data: {
            target_user_id: user_id,
            target_email: email,
            error: emailError.message,
            requesting_user: profile.email
          }
        })

        return new Response(
          JSON.stringify({ 
            success: true, 
            message: 'Profile updated successfully but email update failed',
            warning: emailError.message
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
    }

    // Log successful update
    await supabaseServiceRole.rpc('log_security_event', {
      event_type: 'USER_UPDATED_SUCCESS',
      user_id: user.id,
      event_data: {
        target_user_id: user_id,
        target_email: email || currentProfile.email,
        old_role: currentProfile.role,
        new_role: role || currentProfile.role,
        requesting_user: profile.email
      }
    })

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'User updated successfully'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error in admin-update-user:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
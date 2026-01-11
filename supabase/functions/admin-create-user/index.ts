import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { corsHeaders } from "../_shared/cors.ts";

interface CreateUserRequest {
    email: string;
    password: string;
    fullName: string;
    employeeCode?: string;
    role: string;
    employeeId?: string;
}

interface CreateUserResponse {
    success: boolean;
    message: string;
    error?: string;
    data?: any;
}

serve(async (req) => {
    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        // Only allow POST requests
        if (req.method !== 'POST') {
            return new Response(JSON.stringify({
                success: false,
                message: 'Method not allowed'
            } as CreateUserResponse), {
                status: 405,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json'
                }
            });
        }

        // Get request body
        const { email, password, fullName, employeeCode, role, employeeId }: CreateUserRequest = await req.json();

        // Validate inputs
        if (!email || !password || !fullName || !role) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Missing required fields'
            } as CreateUserResponse), {
                status: 400,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json'
                }
            });
        }

        // Get Authorization header to verify caller
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Missing authorization header'
            } as CreateUserResponse), {
                status: 401,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json'
                }
            });
        }

        // Create Supabase client with user's auth token
        const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
        const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
        const supabaseClient = createClient(supabaseUrl, supabaseKey, {
            global: {
                headers: { Authorization: authHeader }
            }
        });

        // Verify caller is authenticated
        const { data: { user: caller }, error: authError } = await supabaseClient.auth.getUser();

        if (authError || !caller) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Unauthorized: Invalid auth token'
            } as CreateUserResponse), {
                status: 401,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json'
                }
            });
        }

        // Check if caller is admin
        const { data: callerProfile, error: profileError } = await supabaseClient
            .from('profiles')
            .select('role, role_code')
            .eq('id', caller.id)
            .single();

        if (profileError || !callerProfile) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Could not verify user permissions'
            } as CreateUserResponse), {
                status: 403,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json'
                }
            });
        }

        const isAdmin = callerProfile.role === 'admin' ||
            callerProfile.role === 'super_admin' ||
            callerProfile.role_code === 'super_admin' ||
            callerProfile.role_code === 'hr_admin';

        if (!isAdmin) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Unauthorized: Admin privileges required'
            } as CreateUserResponse), {
                status: 403,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json'
                }
            });
        }

        // Create admin client with service role key to bypass RLS and perform admin actions
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const adminClient = createClient(supabaseUrl, serviceRoleKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        });

        // 1. Create the user
        const userMetadata: any = {
            full_name: fullName,
        };
        if (employeeCode) {
            userMetadata.employee_code = employeeCode;
        }

        const { data: userData, error: createError } = await adminClient.auth.admin.createUser({
            email: email,
            password: password,
            email_confirm: true, // Auto confirm
            user_metadata: userMetadata,
        });

        if (createError) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Failed to create user: ' + createError.message
            } as CreateUserResponse), {
                status: 400,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json'
                }
            });
        }

        if (!userData.user) {
            return new Response(JSON.stringify({
                success: false,
                message: 'User creation failed without error'
            } as CreateUserResponse), {
                status: 500,
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'application/json'
                }
            });
        }

        const newUserId = userData.user.id;
        const roleCode = role === 'admin' ? 'hr_admin' : 'user';

        // 2. Update the profile
        const profileUpdate: any = {
            full_name: fullName,
            role: role,
            role_code: roleCode,
            is_system_user: true,
        };

        if (employeeId) {
            profileUpdate.employee_id = employeeId;
        }

        const { error: updateProfileError } = await adminClient
            .from('profiles')
            .update(profileUpdate)
            .eq('id', newUserId);

        if (updateProfileError) {
            console.error('Profile update error:', updateProfileError);
            // Attempt upsert if update failed (maybe row didn't exist yet?)
            const { error: upsertError } = await adminClient
                .from('profiles')
                .upsert({
                    id: newUserId,
                    email: email,
                    ...profileUpdate
                });

            if (upsertError) {
                console.error('Profile upsert error:', upsertError);
            }
        }

        // 3. Update the employee record (only if employeeId is provided)
        if (employeeId) {
            const { error: updateEmployeeError } = await adminClient
                .from('employees')
                .update({
                    user_id: newUserId
                })
                .eq('id', employeeId);

            if (updateEmployeeError) {
                console.error('Employee update error:', updateEmployeeError);
                return new Response(JSON.stringify({
                    success: true, // User created, but linking failed partially
                    message: 'User created but failed to link employee record completely. Please check manually.',
                    error: updateEmployeeError.message
                } as CreateUserResponse), {
                    status: 200, // Return 200 because user WAS created
                    headers: {
                        ...corsHeaders,
                        'Content-Type': 'application/json'
                    }
                });
            }
        }

        // Log the activity
        await supabaseClient
            .from('user_activity_logs')
            .insert({
                user_id: newUserId,
                action: employeeId ? 'user_created_from_employee' : 'user_created_manually',
                details: {
                    created_by: caller.id,
                    employee_id: employeeId || null,
                    role: role
                },
                performed_by: caller.id
            });

        return new Response(JSON.stringify({
            success: true,
            message: 'User created successfully',
            data: { user: userData.user }
        } as CreateUserResponse), {
            status: 200,
            headers: {
                ...corsHeaders,
                'Content-Type': 'application/json'
            }
        });

    } catch (error) {
        console.error('Exception in admin-create-user:', error);
        return new Response(JSON.stringify({
            success: false,
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        } as CreateUserResponse), {
            status: 500,
            headers: {
                ...corsHeaders,
                'Content-Type': 'application/json'
            }
        });
    }
});

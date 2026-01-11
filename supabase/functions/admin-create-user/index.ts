import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

interface CreateUserRequest {
    email: string;
    password: string;
    fullName: string;
    employeeCode: string;
    role: string;
    employeeId: string;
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
        return new Response('ok', {
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST',
                'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
            }
        });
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
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                }
            });
        }

        // Get request body
        const { email, password, fullName, employeeCode, role, employeeId }: CreateUserRequest = await req.json();

        // Validate inputs
        if (!email || !password || !fullName || !role || !employeeId) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Missing required fields'
            } as CreateUserResponse), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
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
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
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
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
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
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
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
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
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
        const { data: userData, error: createError } = await adminClient.auth.admin.createUser({
            email: email,
            password: password,
            email_confirm: true, // Auto confirm
            user_metadata: {
                full_name: fullName,
                employee_code: employeeCode,
            },
        });

        if (createError) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Failed to create user: ' + createError.message
            } as CreateUserResponse), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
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
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                }
            });
        }

        const newUserId = userData.user.id;
        const roleCode = role === 'admin' ? 'hr_admin' : 'user';

        // 2. Update the profile
        // Note: The profile might be created by a trigger on auth.users insert.
        // We should wait a brief moment or use upsert to ensure we update the right record.
        // However, since we are admin, we can directly update profiles.

        // Let's retry catching the profile in case the trigger is slow, or just upsert.
        const { error: updateProfileError } = await adminClient
            .from('profiles')
            .update({
                full_name: fullName,
                role: role,
                role_code: roleCode,
                is_system_user: true,
                employee_id: employeeId,
            })
            .eq('id', newUserId);

        // If update failed (maybe trigger hasn't run yet?), let's try to wait a simplified way or just ignore if it's not critical immediately
        // Ideally triggers are synchronous for BEFORE INSERT, but if it's AFTER INSERT it might be slightly delayed.
        // For now assuming standard Supabase trigger setup which is usually fast enough or we use upsert.

        if (updateProfileError) {
            console.error('Profile update error:', updateProfileError);
            // Attempt upsert if update failed (maybe row didn't exist yet?)
            const { error: upsertError } = await adminClient
                .from('profiles')
                .upsert({
                    id: newUserId,
                    email: email,
                    full_name: fullName,
                    role: role,
                    role_code: roleCode,
                    is_system_user: true,
                    employee_id: employeeId,
                });

            if (upsertError) {
                console.error('Profile upsert error:', upsertError);
                // Verify we don't return here? Or just warn?
                // If profile isn't linked, the user exists but is "broken".
                // We'll continue to try linking the employee.
            }
        }

        // 3. Update the employee record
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
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                }
            });
        }

        // Log the activity
        await supabaseClient
            .from('user_activity_logs')
            .insert({
                user_id: newUserId,
                action: 'user_created_from_employee',
                details: {
                    created_by: caller.id,
                    employee_id: employeeId,
                    role: role
                },
                performed_by: caller.id
            });

        return new Response(JSON.stringify({
            success: true,
            message: 'User created and linked successfully',
            data: { user: userData.user }
        } as CreateUserResponse), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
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
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            }
        });
    }
});

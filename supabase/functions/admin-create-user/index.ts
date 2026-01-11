
// Use specific, stable version from esm.sh
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

// Inline CORS headers to avoid module resolution issues during deployment
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CreateUserRequest {
    email: string;
    password: string;
    fullName: string;
    employeeCode?: string;
    role: string;
    employeeId?: string;
}

Deno.serve(async (req) => {
    // 1. Handle CORS Preflight - FAIL SAFE
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        // 2. Wrap everything in a top-level try-catch to ensure we always return JSON

        // Only allow POST requests
        if (req.method !== 'POST') {
            return new Response(JSON.stringify({
                success: false,
                message: 'Method not allowed'
            }), {
                status: 405,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Get request body
        let body: CreateUserRequest;
        try {
            body = await req.json();
        } catch (e) {
            console.error("JSON Parse Error:", e);
            return new Response(JSON.stringify({
                success: false,
                message: 'Invalid JSON body'
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const { email, password, fullName, employeeCode, role, employeeId } = body;

        // Validate inputs
        if (!email || !password || !fullName || !role) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Missing required fields'
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Get Authorization header
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Missing authorization header'
            }), {
                status: 401,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Initialize Supabase Client
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
            console.error('Missing environment variables');
            return new Response(JSON.stringify({
                success: false,
                message: 'Server misconfiguration: Missing environment variables'
            }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader } }
        });

        // Verify caller
        const { data: { user: caller }, error: authError } = await supabaseClient.auth.getUser();
        if (authError || !caller) {
            console.error("Auth Error:", authError);
            return new Response(JSON.stringify({
                success: false,
                message: 'Unauthorized: Invalid auth token'
            }), {
                status: 401,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Check Permissions
        const { data: callerProfile, error: profileError } = await supabaseClient
            .from('profiles')
            .select('role, role_code')
            .eq('id', caller.id)
            .single();

        if (profileError || !callerProfile) {
            console.error("Profile Error:", profileError);
            return new Response(JSON.stringify({
                success: false,
                message: 'Could not verify user permissions'
            }), {
                status: 403,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const isAdmin = ['admin', 'super_admin'].includes(callerProfile.role) ||
            ['super_admin', 'hr_admin'].includes(callerProfile.role_code || '');

        if (!isAdmin) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Unauthorized: Admin privileges required'
            }), {
                status: 403,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Create Admin Client
        const adminClient = createClient(supabaseUrl, serviceRoleKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        });

        // 1. Create User
        const userMetadata: any = { full_name: fullName };
        if (employeeCode) userMetadata.employee_code = employeeCode;
        if (role) userMetadata.role = role;
        userMetadata.is_system_user = true; // Flag for trigger

        const roleCode = role === 'admin' ? 'hr_admin' : 'user';
        userMetadata.role_code = roleCode;

        const { data: userData, error: createError } = await adminClient.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: userMetadata,
        });

        if (createError) {
            console.error("Create User Error:", createError);
            return new Response(JSON.stringify({
                success: false,
                message: 'Failed to create user: ' + createError.message
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        if (!userData.user) {
            return new Response(JSON.stringify({
                success: false,
                message: 'User creation failed without error'
            }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const newUserId = userData.user.id;

        // 2. Update Profile - Ensure reliability
        const profileUpdate: any = {
            full_name: fullName,
            role: role,
            role_code: roleCode,
            is_system_user: true,
        };
        if (employeeId) profileUpdate.employee_id = employeeId;

        // Upsert to handle both trigger-created and missing profiles
        const { error: upsertError } = await adminClient.from('profiles').upsert({
            id: newUserId,
            email: email,
            ...profileUpdate
        });

        if (upsertError) {
             console.error('Profile upsert error:', upsertError);
             // We don't fail the request here because the user is created in Auth
             // But we should probably log it or warn
        }

        // 3. Link Employee (Optional)
        if (employeeId) {
            const { error: linkError } = await adminClient.from('employees').update({ user_id: newUserId }).eq('id', employeeId);
            if (linkError) console.error("Link employee error:", linkError);
        }

        // Log Activity
        // Use a detached promise for logging to not block response
        Promise.resolve().then(async () => {
            await supabaseClient.from('user_activity_logs').insert({
                user_id: newUserId,
                action: employeeId ? 'user_created_from_employee' : 'user_created_manually',
                details: { created_by: caller.id, employee_id: employeeId || null, role },
                performed_by: caller.id
            }).catch(e => console.error("Logging failed:", e));
        });

        return new Response(JSON.stringify({
            success: true,
            message: 'User created successfully',
            data: { user: userData.user }
        }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error: any) {
        console.error('CRITICAL UNCAUGHT ERROR:', error);
        return new Response(JSON.stringify({
            success: false,
            message: 'Internal server error: ' + (error.message || 'Unknown'),
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

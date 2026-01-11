
// Matching admin-update-password structure exactly
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Use the legacy serve function which is proven to work in your environment
serve(async (req) => {
    // 1. Handle CORS Preflight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const sbUrl = Deno.env.get('SUPABASE_URL');
        const sbServiceKey = Deno.env.get('UPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SERVICE_ROLE_KEY');

        if (!sbUrl || !sbServiceKey) {
            throw new Error("Missing Supabase Environment Variables");
        }

        // 2. Parse Body
        let body;
        try {
            body = await req.json();
        } catch (e) {
            return new Response(JSON.stringify({ success: false, message: 'Invalid JSON' }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const { email, password, fullName, role, employeeCode, employeeId } = body;

        if (!email || !password || !fullName || !role) {
            return new Response(JSON.stringify({
                success: false, message: "Missing required fields"
            }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 3. Auth Context
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response(JSON.stringify({ success: false, message: 'Missing Authorization Header' }), {
                status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const supabaseClient = createClient(sbUrl, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
            global: { headers: { Authorization: authHeader } }
        });

        const { data: { user: caller }, error: authError } = await supabaseClient.auth.getUser();
        if (authError || !caller) {
            return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
                status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Check Admin
        const { data: callerProfile } = await supabaseClient
            .from('profiles')
            .select('role, role_code')
            .eq('id', caller.id)
            .single();

        const isAdmin = callerProfile && (
            ['admin', 'super_admin'].includes(callerProfile.role) ||
            ['super_admin', 'hr_admin'].includes(callerProfile.role_code || '')
        );

        if (!isAdmin) {
            return new Response(JSON.stringify({ success: false, message: 'Forbidden: Admin access required' }), {
                status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 4. Create User (Admin Action)
        const adminClient = createClient(sbUrl, sbServiceKey, {
            auth: { autoRefreshToken: false, persistSession: false }
        });

        const userMetadata: any = { full_name: fullName };
        if (employeeCode) userMetadata.employee_code = employeeCode;

        const { data: userData, error: createError } = await adminClient.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: userMetadata
        });

        if (createError) throw createError;
        if (!userData.user) throw new Error("User created but no object returned");

        const newUserId = userData.user.id;

        // 5. DB Updates
        const profileData: any = {
            full_name: fullName,
            role: role,
            role_code: role === 'admin' ? 'hr_admin' : 'user',
            is_system_user: true
        };
        if (employeeId) profileData.employee_id = employeeId;

        const { error: profileError } = await adminClient.from('profiles').update(profileData).eq('id', newUserId);
        if (profileError) {
            console.warn("Profile update failed, trying upsert");
            await adminClient.from('profiles').upsert({ id: newUserId, email, ...profileData });
        }

        if (employeeId) {
            await adminClient.from('employees').update({ user_id: newUserId }).eq('id', employeeId);
        }

        // Log Activity (Non-blocking)
        Promise.resolve().then(async () => {
            await supabaseClient.from('user_activity_logs').insert({
                user_id: newUserId,
                action: 'user_created',
                details: { created_by: caller.id, role },
                performed_by: caller.id
            });
        });

        return new Response(JSON.stringify({
            success: true,
            message: "User created successfully",
            user: userData.user
        }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error: any) {
        console.error("Critical Error:", error);
        return new Response(JSON.stringify({
            success: false,
            message: error.message || "Internal Server Error"
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

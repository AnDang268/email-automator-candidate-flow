// Definitive "Golden Copy" for stability
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
    // 1. Handle CORS Preflight Loop immediately
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        // 2. Environment Check - CRITICAL
        // If these are missing in the cloud, the function crashes silent-ish
        const sbUrl = Deno.env.get('SUPABASE_URL');
        const sbServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!sbUrl || !sbServiceKey) {
            throw new Error(`Configuration Error: Missing ${!sbUrl ? 'SUPABASE_URL' : 'SUPABASE_SERVICE_ROLE_KEY'}`);
        }

        // 3. Request parsing
        const { email, password, fullName, role, employeeCode, employeeId } = await req.json();

        if (!email || !password || !fullName || !role) {
            return new Response(JSON.stringify({
                success: false,
                message: "Missing required fields (email, password, fullName, role)"
            }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 4. Admin Auth Context
        // using service role key to bypass RLS
        const supabaseAdmin = createClient(sbUrl, sbServiceKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        });

        // 5. Create User
        const userMetadata: any = { full_name: fullName };
        if (employeeCode) userMetadata.employee_code = employeeCode;

        const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
            email: email,
            password: password,
            email_confirm: true,
            user_metadata: userMetadata
        });

        if (createError) throw createError;
        if (!userData.user) throw new Error("User created but no object returned");

        const newUserId = userData.user.id;

        // 6. DB Updates (Profile & Employee)
        const profileData: any = {
            full_name: fullName,
            role: role,
            role_code: role === 'admin' ? 'hr_admin' : 'user',
            is_system_user: true
        };
        if (employeeId) profileData.employee_id = employeeId;

        // Update Profile
        const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update(profileData)
            .eq('id', newUserId);

        // Fallback upsert if update missed
        if (profileError) {
            console.warn("Profile update failed, trying upsert", profileError);
            await supabaseAdmin.from('profiles').upsert({
                id: newUserId,
                email: email,
                ...profileData
            });
        }

        // Link Employee
        if (employeeId) {
            await supabaseAdmin
                .from('employees')
                .update({ user_id: newUserId })
                .eq('id', employeeId);
        }

        // 7. Success Response
        return new Response(JSON.stringify({
            success: true,
            message: "User created successfully",
            user: userData.user
        }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error: any) {
        // 8. Catch-all Error Handler
        // Returns 400 or 500 but WITH CORS headers so frontend can read the error
        console.error("Critical Error:", error);

        return new Response(JSON.stringify({
            success: false,
            message: error.message || "Internal Server Error",
            details: error
        }), {
            status: 500, // Client will see this status
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

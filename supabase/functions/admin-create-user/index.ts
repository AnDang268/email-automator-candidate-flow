import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const appRoles = ["user", "hr_staff", "hr_admin", "admin"] as const;
type AppRole = (typeof appRoles)[number];

const isAppRole = (value: unknown): value is AppRole =>
  typeof value === "string" && appRoles.includes(value as AppRole);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ success: false, message: "Method not allowed" }, 405);
  }

  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return jsonResponse({ success: false, message: "Unauthorized" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Supabase service configuration is missing");
    return jsonResponse({ success: false, message: "Server configuration error" }, 500);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const accessToken = authorization.slice("Bearer ".length).trim();
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !authData.user) {
      return jsonResponse({ success: false, message: "Unauthorized" }, 401);
    }

    const { data: callerProfile, error: profileLookupError } =
      await supabaseAdmin
        .from("profiles")
        .select("role, role_code, is_active")
        .eq("id", authData.user.id)
        .maybeSingle();

    if (profileLookupError) throw profileLookupError;
    if (!callerProfile || callerProfile.is_active === false) {
      return jsonResponse({ success: false, message: "Forbidden" }, 403);
    }

    const callerIsAdmin =
      callerProfile.role === "admin" ||
      callerProfile.role === "super_admin" ||
      callerProfile.role_code === "super_admin";
    const callerIsHrAdmin =
      callerIsAdmin ||
      callerProfile.role === "hr_admin" ||
      callerProfile.role_code === "hr_admin" ||
      callerProfile.role_code === "super_admin";

    if (!callerIsHrAdmin) {
      return jsonResponse({ success: false, message: "Forbidden" }, 403);
    }

    const body = await req.json();
    const { email, password, fullName, role, employeeCode, employeeId } = body;
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof fullName !== "string" ||
      !email.trim() ||
      !password ||
      !fullName.trim() ||
      !isAppRole(role) ||
      (employeeCode !== undefined && typeof employeeCode !== "string") ||
      (employeeId !== undefined && typeof employeeId !== "string")
    ) {
      return jsonResponse({ success: false, message: "Invalid request data" }, 400);
    }

    if ((role === "admin" || role === "hr_admin") && !callerIsAdmin) {
      return jsonResponse(
        { success: false, message: "Only an admin can assign privileged roles" },
        403,
      );
    }

    const { data: userData, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email: email.trim(),
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName.trim(),
          ...(employeeCode ? { employee_code: employeeCode } : {}),
        },
      });

    if (createError) throw createError;
    if (!userData.user) throw new Error("User creation returned no user");

    const roleCode =
      role === "admin"
        ? "super_admin"
        : role === "hr_admin"
          ? "hr_admin"
          : role === "hr_staff"
            ? "hr_staff"
            : "user";
    const profileData = {
      full_name: fullName.trim(),
      role,
      role_code: roleCode,
      is_system_user: true,
      ...(employeeId ? { employee_id: employeeId } : {}),
    };

    const { error: saveProfileError } = await supabaseAdmin
      .from("profiles")
      .upsert({
        id: userData.user.id,
        email: email.trim(),
        ...profileData,
      });
    if (saveProfileError) throw saveProfileError;

    if (employeeId) {
      const { error: employeeError } = await supabaseAdmin
        .from("employees")
        .update({ user_id: userData.user.id })
        .eq("id", employeeId);
      if (employeeError) throw employeeError;
    }

    return jsonResponse({
      success: true,
      message: "User created successfully",
      userId: userData.user.id,
    });
  } catch (error) {
    console.error(
      "User creation failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return jsonResponse(
      { success: false, message: "User creation failed" },
      500,
    );
  }
});

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

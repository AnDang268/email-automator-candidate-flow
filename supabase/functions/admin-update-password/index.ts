import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

interface UpdatePasswordRequest {
  targetUserId: string;
  newPassword: string;
}

interface UpdatePasswordResponse {
  success: boolean;
  message: string;
  error?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers":
          "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  try {
    // Only allow POST requests
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Method not allowed",
        } as UpdatePasswordResponse),
        {
          status: 405,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Get request body
    const { targetUserId, newPassword }: UpdatePasswordRequest =
      await req.json();

    // Validate inputs
    if (!targetUserId || !newPassword) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Missing required fields: targetUserId and newPassword",
        } as UpdatePasswordResponse),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Validate password strength
    if (newPassword.length < 8) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Password must be at least 8 characters long",
        } as UpdatePasswordResponse),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    if (!/(?=.*[A-Za-z])/.test(newPassword) || !/(?=.*\d)/.test(newPassword)) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Password must contain both letters and numbers",
        } as UpdatePasswordResponse),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Get Authorization header to verify caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Missing authorization header",
        } as UpdatePasswordResponse),
        {
          status: 401,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Create Supabase client with user's auth token
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseClient = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    // Verify caller is authenticated
    const {
      data: { user: caller },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !caller) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Unauthorized: Invalid auth token",
        } as UpdatePasswordResponse),
        {
          status: 401,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Check if caller is admin
    const { data: callerProfile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("role, role_code")
      .eq("id", caller.id)
      .single();

    if (profileError || !callerProfile) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Could not verify user permissions",
        } as UpdatePasswordResponse),
        {
          status: 403,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    const isAdmin =
      callerProfile.role === "admin" ||
      callerProfile.role === "super_admin" ||
      callerProfile.role_code === "super_admin" ||
      callerProfile.role_code === "hr_admin";

    if (!isAdmin) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Unauthorized: Admin privileges required",
        } as UpdatePasswordResponse),
        {
          status: 403,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Prevent admin from changing their own password via this method
    if (targetUserId === caller.id) {
      return new Response(
        JSON.stringify({
          success: false,
          message:
            "Cannot change your own password via this method. Use profile settings instead.",
        } as UpdatePasswordResponse),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Create admin client with service role key
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Update user password using Admin API
    const { data: updateData, error: updateError } =
      await adminClient.auth.admin.updateUserById(targetUserId, {
        password: newPassword,
      });

    if (updateError) {
      console.error("Error updating password:", updateError);
      return new Response(
        JSON.stringify({
          success: false,
          message: "Failed to update password",
          error: updateError.message,
        } as UpdatePasswordResponse),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    if (!updateData.user) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "User not found",
        } as UpdatePasswordResponse),
        {
          status: 404,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Log the activity
    const { error: logError } = await supabaseClient
      .from("user_activity_logs")
      .insert({
        user_id: targetUserId,
        action: "password_changed_by_admin",
        details: {
          changed_by: caller.id,
          changed_at: new Date().toISOString(),
          via: "edge_function",
        },
        performed_by: caller.id,
      });

    if (logError) {
      console.warn("Failed to log activity:", logError);
      // Don't fail the request if logging fails
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Password updated successfully for user: ${updateData.user.email}`,
      } as UpdatePasswordResponse),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      },
    );
  } catch (error) {
    console.error("Exception in admin-update-password:", error);
    return new Response(
      JSON.stringify({
        success: false,
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error",
      } as UpdatePasswordResponse),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      },
    );
  }
});

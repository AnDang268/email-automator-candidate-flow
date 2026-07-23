const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env");
const envContent = fs.readFileSync(envPath, "utf8");
const env = {};
envContent.split("\n").forEach((line) => {
  const match = line.match(/^\s*([^#=]+)\s*=\s*(.*)\s*$/);
  if (match) {
    env[match[1].trim()] = match[2]
      .trim()
      .replace(/^['"]|['"]$/g, "")
      .trim();
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey =
  env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_SERVICE_ROLE_KEY;

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  "Content-Type": "application/json",
  Prefer: "resolution=merge-duplicates",
};

async function assignRole() {
  const userId = "38553fba-75de-44d4-bb4d-f345118730ca"; // An Dang

  // 1. Ensure the 'bod' role exists in the roles table
  const checkRoleRes = await fetch(`${supabaseUrl}/rest/v1/roles?code=eq.bod`, {
    headers,
  });
  const roles = await checkRoleRes.json();
  console.log("Check 'bod' role:", roles);

  if (roles.length === 0) {
    console.log("Creating 'bod' role...");
    // Fetch a role group ID to link
    const rgRes = await fetch(`${supabaseUrl}/rest/v1/role_groups?limit=1`, {
      headers,
    });
    const rgs = await rgRes.json();
    const rgId = rgs[0]?.id;

    await fetch(`${supabaseUrl}/rest/v1/roles`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        code: "bod",
        name: "Board of Directors",
        description: "Ban Giám Đốc - Toàn quyền xem báo cáo và feedback",
        is_active: true,
        permissions: {},
        role_group_id: rgId,
        color: "#9333EA",
      }),
    });
  }

  // 2. Associate An Dang with the 'bod' role in user_roles table
  console.log("Associating user with 'bod' role...");
  const res = await fetch(`${supabaseUrl}/rest/v1/user_roles`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      user_id: userId,
      role_code: "bod",
    }),
  });

  console.log("Status:", res.status);
  const text = await res.text();
  console.log("Response:", text);
}

assignRole().catch(console.error);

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
// Use service role key to bypass RLS and view actual DB data
const supabaseKey =
  env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.log("Supabase URL or Service Role Key not found in .env");
  process.exit(1);
}

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  "Content-Type": "application/json",
};

async function checkData() {
  const reportsRes = await fetch(
    `${supabaseUrl}/rest/v1/bod_quarterly_reports?select=*`,
    { headers },
  );
  const reports = await reportsRes.json();
  console.log("Reports in DB count:", reports.length);
  reports.forEach((r) => {
    console.log(
      `- Report: id=${r.id}, dept=${r.department_id}, year=${r.year}, quarter=${r.quarter}, manager=${r.manager_id}, status=${r.status}`,
    );
  });

  const profilesRes = await fetch(
    `${supabaseUrl}/rest/v1/profiles?select=id,full_name,email,role`,
    { headers },
  );
  const profiles = await profilesRes.json();
  console.log("\nProfiles count:", profiles.length);
  profiles.forEach((p) => {
    console.log(
      `- Profile: id=${p.id}, name=${p.full_name}, email=${p.email}, role=${p.role}`,
    );
  });

  const userRolesRes = await fetch(
    `${supabaseUrl}/rest/v1/user_roles?select=*,role:roles(code,name)`,
    { headers },
  );
  const userRoles = await userRolesRes.json();
  console.log("\nUser Roles count:", userRoles.length);
  userRoles.forEach((ur) => {
    console.log(
      `- UserRole: user_id=${ur.user_id}, role_code=${ur.role_code}, role_name=${ur.role?.name}`,
    );
  });
}

checkData().catch(console.error);

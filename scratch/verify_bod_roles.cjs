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
};

async function verify() {
  const res = await fetch(
    `${supabaseUrl}/rest/v1/user_roles?select=*,role:roles(code,name)`,
    { headers },
  );
  const data = await res.json();
  console.log("Current User Roles in Database:");
  data.forEach((ur) => {
    console.log(
      `- User ID: ${ur.user_id}, Role Code: ${ur.role_code}, Role Name: ${ur.role?.name}`,
    );
  });
}

verify().catch(console.error);

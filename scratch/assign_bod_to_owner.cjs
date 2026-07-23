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
  const userId = "a782ebaf-630e-4ca8-a772-0ff6fcde648d"; // andang0376435133@gmail.com

  console.log("Associating user andang0376435133@gmail.com with 'bod' role...");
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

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
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;

console.log("Resolved URL:", supabaseUrl);
console.log(
  "Resolved Key prefix:",
  supabaseKey ? supabaseKey.slice(0, 15) : "none",
);

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
};

async function testFetch() {
  const res = await fetch(`${supabaseUrl}/rest/v1/departments?select=*`, {
    headers,
  });
  console.log("Status:", res.status);
  const text = await res.text();
  console.log("Response text:", text.slice(0, 500));
}

testFetch().catch(console.error);

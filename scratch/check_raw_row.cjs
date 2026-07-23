const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env");
const envContent = fs.readFileSync(envPath, "utf8");
const env = {};
envContent.split("\n").forEach((line) => {
  const match = line.match(/^\s*([^#=]+)\s*=\s*(.*)\s*$/);
  if (match) {
    env[match[1].trim()] = match[2].trim().replace(/^['"]|['"]$/g, "");
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  "Content-Type": "application/json",
};

async function checkRow() {
  const response = await fetch(
    `${supabaseUrl}/rest/v1/bod_quarterly_reports?id=eq.5dad2450-6de8-4352-af9f-3a9170c11a7f`,
    { headers },
  );
  const data = await response.json();
  console.log("Raw row:", JSON.stringify(data[0], null, 2));
}

checkRow().catch(console.error);

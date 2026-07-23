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

if (!supabaseUrl || !supabaseKey) {
  console.log("Supabase URL or Key not found in .env");
  process.exit(1);
}

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  "Content-Type": "application/json",
};

async function checkReports() {
  const response = await fetch(
    `${supabaseUrl}/rest/v1/bod_quarterly_reports?select=*,department:departments(name)`,
    { headers },
  );
  const data = await response.json();
  console.log("Reports count:", data.length);
  data.forEach((r, idx) => {
    console.log(
      `${idx + 1}: id=${r.id}, year=${r.year}, quarter=${r.quarter}, department=${r.department?.name}, status=${r.status}, manager_id=${r.manager_id}`,
    );
  });
}

checkReports().catch(console.error);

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

async function checkReports() {
  const url = `${supabaseUrl}/rest/v1/bod_quarterly_reports?select=*,department:departments(name),tasks:bod_quarterly_tasks(*)&order=year.desc,quarter.desc`;
  const response = await fetch(url, { headers });
  const data = await response.json();
  console.log("Reports fetched count:", data.length);
  data.forEach((r, idx) => {
    console.log(
      `${idx + 1}: id=${r.id}, year=${r.year}, quarter=${r.quarter}, dept=${r.department?.name}, tasksCount=${r.tasks?.length}`,
    );
  });
}

checkReports().catch(console.error);

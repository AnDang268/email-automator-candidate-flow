/**
 * Simple script to fix calendar events organizer_id
 * Run with: node fix-events-simple.js
 */

const https = require('https');
const fs = require('fs');

// Load .env file
const envFile = fs.readFileSync('.env', 'utf8');
const envVars = {};
envFile.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    envVars[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, '');
  }
});

const SUPABASE_URL = envVars.VITE_SUPABASE_URL;
const SUPABASE_KEY = envVars.SUPABASE_SERVICE_ROLE_KEY || envVars.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing VITE_SUPABASE_URL or SUPABASE_KEY in .env');
  process.exit(1);
}

console.log('🔧 Fixing calendar events organizer_id...\n');
console.log('📌 Using Supabase URL:', SUPABASE_URL);
console.log('📌 Using API Key:', SUPABASE_KEY.substring(0, 20) + '...\n');

// Run SQL via Supabase REST API
const sqlQuery = `
UPDATE calendar_events ce
SET
  organizer_id = ce.created_by,
  organizer_name = COALESCE(u.full_name, u.email, 'Unknown'),
  organizer_email = u.email
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
WHERE ce.created_by IS NOT NULL
  AND ce.organizer_id IS NULL
  AND au.id = ce.created_by;
`;

const url = new URL('/rest/v1/rpc/exec_sql', SUPABASE_URL);

const postData = JSON.stringify({
  query: sqlQuery
});

const options = {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`,
    'Content-Length': postData.length
  }
};

const req = https.request(url, options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    if (res.statusCode === 200 || res.statusCode === 201) {
      console.log('✅ Migration executed successfully!\n');
      console.log('Response:', data);
      console.log('\n🎉 Done! Refresh your calendar page to see the events.');
    } else {
      console.error('❌ Error:', res.statusCode, res.statusMessage);
      console.error('Response:', data);
      console.log('\n⚠️  Please run the SQL manually in Supabase Dashboard > SQL Editor');
      console.log('\nSQL to run:');
      console.log(sqlQuery);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Request failed:', error.message);
  console.log('\n⚠️  Please run the SQL manually in Supabase Dashboard > SQL Editor');
  console.log('\nSQL to run:');
  console.log(sqlQuery);
});

req.write(postData);
req.end();

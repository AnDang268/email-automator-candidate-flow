import * as dotenv from 'dotenv';
dotenv.config({ path: '.env', override: true });

const url = process.env.VITE_SUPABASE_URL || '';
const key = process.env.VITE_SUPABASE_ANON_KEY || '';

async function fetchSpec() {
  try {
    const res = await fetch(`${url}/rest/v1/?apikey=${key}`);
    const json = await res.json();
    if (json.definitions && json.definitions.company_info) {
      console.log('COLUMNS:', Object.keys(json.definitions.company_info.properties).join(', '));
    } else {
      console.log('NO COMPANY_INFO');
    }
  } catch (e) {
    console.error(e);
  }
}
fetchSpec();

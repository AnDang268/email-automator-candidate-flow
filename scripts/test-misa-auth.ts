import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testFetch() {
  const { data: configData, error } = await supabase.from('app_config').select('key, value').like('key', 'MISA_AMIS_%').eq('is_active', true);
  if (error || !configData) {
    console.error('Error fetching config:', error);
    return;
  }
  
  const config: any = {};
  configData.forEach(item => {
    if (item.key === 'MISA_AMIS_ACT_APP_ID') config.app_id = item.value;
    if (item.key === 'MISA_AMIS_ACT_ACCESS_CODE') config.access_code = item.value;
    if (item.key === 'MISA_AMIS_ACT_ORG_CODE') config.org_code = item.value;
    if (item.key === 'MISA_AMIS_ACT_BASE_URL') config.base_url = item.value;
  });

  console.log("Config loaded:", config.app_id ? "YES" : "NO");

  const authUrl = config.base_url + '/api/oauth/actopen/connect';
  console.log("POST", authUrl);
  
  try {
    const tokenRes = await fetch(authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: config.app_id,
        access_code: config.access_code,
        org_company_code: config.org_code
      })
    });
    
    console.log("Token Status:", tokenRes.status);
    const text = await tokenRes.text();
    console.log("Token response:", text);

    if (!tokenRes.ok) return;

    const tokenData = JSON.parse(text);
    const innerData = JSON.parse(tokenData.Data);
    const token = innerData.access_token;

    const dictUrl = config.base_url + '/apir/sync/actopen/get_dictionary';
    const payload = {
        data_type: 1, 
        skip: 0, 
        take: 100, 
        app_id: config.app_id, 
        last_sync_time: "2020-01-01T00:00:00"
    };

    console.log("POST", dictUrl, JSON.stringify(payload));
    const dictRes = await fetch(dictUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-MISA-AccessToken': token
        },
        body: JSON.stringify(payload)
    });

    console.log("Dict Status:", dictRes.status);
    console.log("Dict Response:", await dictRes.text());

  } catch(e) {
    console.error("Fetch Error:", e);
  }
}

testFetch();

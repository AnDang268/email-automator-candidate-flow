import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function scan() {
  const { data: configData } = await supabase.from('app_config').select('key, value').like('key', 'MISA_AMIS_%').eq('is_active', true);
  const config: any = {};
  configData!.forEach(item => {
    if (item.key === 'MISA_AMIS_ACT_APP_ID') config.app_id = item.value;
    if (item.key === 'MISA_AMIS_ACT_ACCESS_CODE') config.access_code = item.value;
    if (item.key === 'MISA_AMIS_ACT_ORG_CODE') config.org_code = item.value;
    if (item.key === 'MISA_AMIS_ACT_BASE_URL') config.base_url = item.value;
  });

  const authUrl = config.base_url + '/api/oauth/actopen/connect';
  const tokenRes = await fetch(authUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: config.app_id, access_code: config.access_code, org_company_code: config.org_code })
  });
  
  const tokenData = await tokenRes.json();
  const innerData = JSON.parse(tokenData.Data);
  const token = innerData.access_token;

  const dictUrl = config.base_url + '/apir/sync/actopen/get_dictionary';
  
  for (let dt = 1; dt <= 15; dt++) {
    const payload = { data_type: dt, skip: 0, take: 5, app_id: config.app_id, last_sync_time: "2020-01-01T00:00:00" };
    const res = await fetch(dictUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-MISA-AccessToken': token },
        body: JSON.stringify(payload)
    });
    const txt = await res.text();
    let name = "Unknown";
    try {
       const parsed = JSON.parse(txt);
       if (parsed.Success && parsed.Data && parsed.Data !== '[]') {
           const innerDataArray = JSON.parse(parsed.Data);
           if (innerDataArray.length > 0) {
               name = Object.keys(innerDataArray[0]).slice(0, 4).join(', ');
           }
       }
    } catch(e) {}
    console.log(`Data Type ${dt}: Status ${res.status}, Sample Keys: ${name}`);
  }
}

scan();

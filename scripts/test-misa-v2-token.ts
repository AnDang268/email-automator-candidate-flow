import * as dotenv from 'dotenv';
dotenv.config();

const BASE_URL = process.env.MISA_AMIS_ACT_BASE_URL || 'https://actapp.misa.vn';
const APP_ID = process.env.MISA_AMIS_ACT_APP_ID;
const ACCESS_CODE = process.env.MISA_AMIS_ACT_ACCESS_CODE;

async function testV2() {
  console.log('App ID loaded:', APP_ID ? 'YES' : 'NO');
  console.log('Access Code loaded:', ACCESS_CODE ? 'YES' : 'NO');
  
  const url = `${BASE_URL}/api/v2/Account`;
  console.log(`Testing v2 Token API: ${url}`);
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: APP_ID,
        client_secret: ACCESS_CODE
      })
    });

    console.log('Status:', response.status);
    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));
  } catch (err: any) {
    console.error('Fetch Error:', err.message);
  }
}

testV2();

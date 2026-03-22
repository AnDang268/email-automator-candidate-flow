import * as dotenv from 'dotenv';
dotenv.config();

const BASE_URL = process.env.MISA_AMIS_ACT_BASE_URL || 'https://actapp.misa.vn';
const APP_ID = process.env.MISA_AMIS_ACT_APP_ID;
const ACCESS_CODE = process.env.MISA_AMIS_ACT_ACCESS_CODE;

async function testDirect() {
  const url = `${BASE_URL}/apir/sync/actopen/get_dictionary`;
  console.log(`Testing Direct Dictionary API: ${url}`);
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 
        'Content-Type': 'application/json',
        'X-MISA-AccessToken': ACCESS_CODE
    },
    body: JSON.stringify({
      data_type: 1, // Customers
      skip: 0,
      take: 10,
      app_id: APP_ID
    })
  });

  console.log('Status:', response.status);
  const data = await response.json();
  console.log('Response:', JSON.stringify(data, null, 2));
}

testDirect();

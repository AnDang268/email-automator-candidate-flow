import fetch from 'node-fetch';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const config = {
    app_id: process.env.MISA_AMIS_ACT_APP_ID,
    access_code: process.env.MISA_AMIS_ACT_ACCESS_CODE,
    org_code: process.env.MISA_AMIS_ACT_ORG_CODE,
    base_url: process.env.MISA_AMIS_ACT_BASE_URL
};

async function testItemMapping() {
    console.log('--- Authenticating ---');
    const authUrl = `${config.base_url}/api/oauth/actopen/connect`;
    const tokenResponse = await fetch(authUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            app_id: config.app_id,
            access_code: config.access_code,
            org_company_code: config.org_code
        })
    });
    const tokenData = await tokenResponse.json();
    const accessToken = JSON.parse(tokenData.Data).access_token;

    console.log('--- Searching for product "23248 DYZV" ---');
    const dictionaryUrl = `${config.base_url}/apir/sync/actopen/get_dictionary`;
    const dictionaryResponse = await fetch(dictionaryUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-MISA-AccessToken': accessToken
        },
        body: JSON.stringify({
            data_type: 2,
            skip: 0,
            take: 200, // Try to find it in the first 200
            app_id: config.app_id,
            last_sync_time: "2020-01-01T00:00:00"
        })
    });

    const misaData = await dictionaryResponse.json();
    const items = typeof misaData.Data === 'string' ? JSON.parse(misaData.Data) : misaData.Data;
    
    const target = items.find(i => i.inventory_item_code === '23248 DYZV');
    if (target) {
        console.log('FOUND ITEM:');
        console.log(JSON.stringify(target, null, 2));
    } else {
        console.log('Item not found in the first 200 records.');
        console.log('Sample item keys:', Object.keys(items[0]).join(', '));
    }
}

testItemMapping();

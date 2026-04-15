import fetch from 'node-fetch';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const config = {
    app_id: process.env.MISA_AMIS_ACT_APP_ID,
    access_code: process.env.MISA_AMIS_ACT_ACCESS_CODE,
    org_code: process.env.MISA_AMIS_ACT_ORG_CODE,
    base_url: process.env.MISA_AMIS_ACT_BASE_URL
};

async function testMisa() {
    console.log('--- Authenticating with MISA ---');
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
    if (!tokenData.Success) {
        console.error('Auth Failed:', tokenData.ErrorMessage);
        return;
    }

    const innerData = JSON.parse(tokenData.Data);
    const accessToken = innerData.access_token;
    console.log('Access Token Acquired.');

    console.log('\n--- Fetching Inventory Items (dataType 2) ---');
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
            take: 1,
            app_id: config.app_id,
            last_sync_time: "2020-01-01T00:00:00"
        })
    });

    const misaData = await dictionaryResponse.json();
    if (!misaData.Success) {
        console.error('API Failed:', misaData.ErrorMessage);
        return;
    }

    const items = typeof misaData.Data === 'string' ? JSON.parse(misaData.Data) : misaData.Data;
    console.log('First Item Data:');
    console.log(JSON.stringify(items[0], null, 2));
}

testMisa();

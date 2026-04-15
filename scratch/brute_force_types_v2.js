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

async function testTypes() {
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

    const typesToTest = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
    const dictionaryUrl = `${config.base_url}/apir/sync/actopen/get_dictionary`;

    for (const type of typesToTest) {
        process.stdout.write(`Testing ${type}... `);
        const dictionaryResponse = await fetch(dictionaryUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-MISA-AccessToken': accessToken
            },
            body: JSON.stringify({
                data_type: type,
                skip: 0,
                take: 1,
                app_id: config.app_id,
                last_sync_time: "2020-01-01T00:00:00"
            })
        });
        const misaData = await dictionaryResponse.json();
        if (misaData.Success && misaData.Data) {
            const items = typeof misaData.Data === 'string' ? JSON.parse(misaData.Data) : misaData.Data;
            if (items && items.length > 0) {
                console.log(`FOUND: ${Object.keys(items[0]).join(', ')}`);
                console.log('Sample:', JSON.stringify(items[0], null, 2));
            } else {
                console.log('Empty.');
            }
        } else {
            console.log(`FAILED: ${misaData.ErrorMessage || 'No info'}`);
        }
    }
}

testTypes();

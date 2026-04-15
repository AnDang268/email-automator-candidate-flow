import fetch from 'node-fetch';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const url = 'https://gfsokdunlgahmjdarwaf.supabase.co/functions/v1/misa-sync';
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

async function triggerSync(entity) {
    console.log(`--- Triggering Sync for ${entity} ---`);
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${anonKey}`
        },
        body: JSON.stringify({
            entity: entity,
            mode: 'full'
        })
    });

    const result = await response.json();
    console.log(JSON.stringify(result, null, 2));
}

async function run() {
    await triggerSync('products');
}

run();
